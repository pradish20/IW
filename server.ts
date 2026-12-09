import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type Request, type Response } from 'express';

const PORT = Number(process.env.PORT) || 3000;
const OWNER_AUTH_FILE = path.resolve(process.cwd(), '.owner-auth.json');
const SESSION_SECRET =
  process.env.ADMIN_SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');
const TOKEN_TTL_MS = 4 * 60 * 60 * 1000; // 4 hours

interface StoredOwnerCredential {
  salt: string;
  hash: string;
  claimedAt: string;
}

const loginAttempts = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || now > entry.resetAt) {
    loginAttempts.set(ip, { count: 1, resetAt: now + 10 * 60 * 1000 });
    return true;
  }
  if (entry.count >= 15) {
    return false;
  }
  entry.count += 1;
  return true;
}

function getEnvPasscode(): string {
  return process.env.ADMIN_OWNER_PASSCODE?.trim() ?? '';
}

function readStoredCredential(): StoredOwnerCredential | null {
  try {
    if (!fs.existsSync(OWNER_AUTH_FILE)) return null;
    const raw = fs.readFileSync(OWNER_AUTH_FILE, 'utf8');
    const parsed = JSON.parse(raw) as StoredOwnerCredential;
    if (typeof parsed.salt === 'string' && typeof parsed.hash === 'string') {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function saveStoredCredential(passcode: string): void {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(passcode, salt, 64).toString('hex');
  const payload: StoredOwnerCredential = {
    salt,
    hash,
    claimedAt: new Date().toISOString(),
  };
  fs.writeFileSync(OWNER_AUTH_FILE, JSON.stringify(payload, null, 2), {
    encoding: 'utf8',
    mode: 0o600,
  });
}

function verifyPasscode(candidate: string): boolean {
  const envPasscode = getEnvPasscode();
  if (envPasscode) {
    const a = crypto.createHash('sha256').update(candidate).digest();
    const b = crypto.createHash('sha256').update(envPasscode).digest();
    return crypto.timingSafeEqual(a, b);
  }

  const stored = readStoredCredential();
  if (!stored) return false;
  const candidateHash = crypto.scryptSync(candidate, stored.salt, 64);
  const storedHash = Buffer.from(stored.hash, 'hex');
  if (candidateHash.length !== storedHash.length) return false;
  return crypto.timingSafeEqual(candidateHash, storedHash);
}

function signOwnerToken(): string {
  const payload = {
    sub: 'website-owner',
    role: 'owner',
    exp: Date.now() + TOKEN_TTL_MS,
    jti: crypto.randomBytes(12).toString('hex'),
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encodedPayload)
    .digest('base64url');
  return `${encodedPayload}.${sig}`;
}

function verifyOwnerToken(token: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [encodedPayload, sig] = parts;
  if (!encodedPayload || !sig) return false;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encodedPayload)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) return false;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return false;

  try {
    const decoded = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8')) as {
      role?: string;
      exp?: number;
    };
    return decoded.role === 'owner' && typeof decoded.exp === 'number' && decoded.exp > Date.now();
  } catch {
    return false;
  }
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/admin/auth/status', (_req: Request, res: Response) => {
    const configuredViaEnv = Boolean(getEnvPasscode());
    const claimed = configuredViaEnv || Boolean(readStoredCredential());
    res.json({ configuredViaEnv, claimed });
  });

  app.post('/api/admin/auth/claim', (req: Request, res: Response) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(ip)) {
      res.status(429).json({ error: 'Too many attempts. Please wait a few minutes.' });
      return;
    }

    if (getEnvPasscode() || readStoredCredential()) {
      res.status(409).json({ error: 'Owner passcode has already been claimed or configured.' });
      return;
    }

    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode : '';
    if (passcode.trim().length < 8) {
      res.status(400).json({ error: 'Owner passcode must be at least 8 characters.' });
      return;
    }

    saveStoredCredential(passcode);
    const token = signOwnerToken();
    res.json({ token });
  });

  app.post('/api/admin/auth/login', (req: Request, res: Response) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(ip)) {
      res.status(429).json({ error: 'Too many attempts. Please wait a few minutes.' });
      return;
    }

    if (!getEnvPasscode() && !readStoredCredential()) {
      res.status(400).json({ error: 'Owner passcode is not set yet. Claim owner access first.' });
      return;
    }

    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode : '';
    if (!passcode || !verifyPasscode(passcode)) {
      res.status(401).json({ error: 'Invalid owner passcode.' });
      return;
    }

    const token = signOwnerToken();
    res.json({ token });
  });

  app.get('/api/admin/auth/verify', (req: Request, res: Response) => {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!token || !verifyOwnerToken(token)) {
      res.status(401).json({ authorized: false });
      return;
    }
    res.json({ authorized: true });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`IW Industry World server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
