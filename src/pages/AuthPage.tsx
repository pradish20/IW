import React, { useEffect, useState } from 'react';
import { Check, CheckCircle2, Copy, KeyRound, Mail, ShieldCheck } from 'lucide-react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import {
  DEMO_CREDENTIALS,
  previewSignIn,
  previewSignUp,
  previewVerifyEmail,
} from '../services/previewStore';

export function AuthPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, isConfigured, isSandboxMode, refreshAccount } = useAuth();

  const initialMode = location.pathname === '/signup' ? 'signup' : 'signin';
  const [mode, setMode] = useState<'signin' | 'signup'>(initialMode);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [verificationSentTo, setVerificationSentTo] = useState<string | null>(null);
  const [sandboxNewUserId, setSandboxNewUserId] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    setMode(location.pathname === '/signup' ? 'signup' : 'signin');
  }, [location.pathname]);

  useEffect(() => {
    if (user && !sandboxNewUserId) {
      const next = searchParams.get('next');
      if (next && next.startsWith('/') && !next.toLowerCase().startsWith('/admin')) {
        navigate(next, { replace: true });
      } else {
        navigate('/dashboard', { replace: true });
      }
    }
  }, [user, navigate, searchParams, sandboxNewUserId]);

  const fillDemoAccount = (demoEmail: string, demoPassword: string) => {
    setMode('signin');
    setError(null);
    setInfoMessage(null);
    setEmail(demoEmail);
    setPassword(demoPassword);
  };

  const copyCredential = async (key: string, value: string) => {
    await navigator.clipboard.writeText(value);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1500);
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);

    if (!email.trim() || !password) {
      setError('Please enter both your email address and password.');
      return;
    }

    setSubmitting(true);
    try {
      if (!isConfigured || !supabase) {
        previewSignIn(email, password);
        setSandboxNewUserId(null);
        await refreshAccount();
        return;
      }

      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (signInError) {
        if (signInError.message.toLowerCase().includes('email not confirmed')) {
          setVerificationSentTo(email.trim());
          setError(
            'Your email address has not been verified yet. Please check your inbox or resend the verification email below.'
          );
        } else {
          setError(signInError.message);
        }
        return;
      }

      if (data.session) {
        await refreshAccount();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);

    if (!fullName.trim()) {
      setError('Please enter your primary contact name.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid business email address.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      if (!isConfigured || !supabase) {
        const created = previewSignUp(email, password, fullName);
        setSandboxNewUserId(created.id);
        setVerificationSentTo(created.email);
        return;
      }

      const redirectTo = `${window.location.origin}/dashboard`;
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: redirectTo,
          data: {
            full_name: fullName.trim(),
          },
        },
      });

      if (signUpError) {
        setError(signUpError.message);
        return;
      }

      if (data.user && !data.session) {
        setVerificationSentTo(email.trim());
      } else if (data.session) {
        await refreshAccount();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create account.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSandboxVerifyAndContinue = async () => {
    if (!sandboxNewUserId) return;
    previewVerifyEmail(sandboxNewUserId);
    setSandboxNewUserId(null);
    await refreshAccount();
    navigate('/dashboard', { replace: true });
  };

  const handleResendVerification = async () => {
    if (!supabase || !verificationSentTo) return;
    setResending(true);
    setError(null);
    setInfoMessage(null);

    try {
      const { error: resendErr } = await supabase.auth.resend({
        type: 'signup',
        email: verificationSentTo,
        options: {
          emailRedirectTo: `${window.location.origin}/dashboard`,
        },
      });
      if (resendErr) {
        setError(resendErr.message);
      } else {
        setInfoMessage(`A fresh verification link has been sent to ${verificationSentTo}.`);
      }
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left context + Dummy Credentials panel (only in Preview Sandbox Mode) */}
        <div className="lg:col-span-5 space-y-6">
          <div className="space-y-3">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              {mode === 'signup'
                ? 'Create your company account'
                : 'Sign in to IW Industry World'}
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              {mode === 'signup'
                ? 'One account represents one legal company. After verifying your email, you will complete your company profile for one-time administrator approval.'
                : 'Access your company verification status, saved organization profile, sponsorship submissions, or administrator review queue.'}
            </p>
          </div>

          {isSandboxMode && (
            <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
              <div className="flex items-center gap-2 text-slate-900">
                <KeyRound className="w-4 h-4 text-blue-700" aria-hidden="true" />
                <h2 className="text-sm font-bold">Dummy Login Credentials (Preview Mode)</h2>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Use any of these pre-seeded sandbox accounts to test the full verification and
                sponsorship workflow immediately:
              </p>

              <div className="space-y-3">
                {[
                  { key: 'company', item: DEMO_CREDENTIALS.company },
                  { key: 'pending', item: DEMO_CREDENTIALS.pendingCompany },
                ].map(({ key, item }) => (
                  <div
                    key={key}
                    className="p-3.5 bg-slate-50 border border-slate-200 rounded-md space-y-2 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-900">{item.label}</span>
                      <button
                        type="button"
                        onClick={() => fillDemoAccount(item.email, item.password)}
                        className="px-2.5 py-1 text-[11px] font-semibold text-white bg-slate-900 hover:bg-blue-800 rounded whitespace-nowrap cursor-pointer"
                      >
                        Use Login
                      </button>
                    </div>
                    <div className="space-y-1 font-mono text-[11px] text-slate-700">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate">ID: {item.email}</span>
                        <button
                          type="button"
                          onClick={() => copyCredential(`${key}-email`, item.email)}
                          aria-label={`Copy ${item.label} email`}
                          className="text-slate-500 hover:text-slate-900 cursor-pointer"
                        >
                          {copiedKey === `${key}-email` ? (
                            <Check className="w-3.5 h-3.5 text-emerald-700" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span>PW: {item.password}</span>
                        <button
                          type="button"
                          onClick={() => copyCredential(`${key}-pw`, item.password)}
                          aria-label={`Copy ${item.label} password`}
                          className="text-slate-500 hover:text-slate-900 cursor-pointer"
                        >
                          {copiedKey === `${key}-pw` ? (
                            <Check className="w-3.5 h-3.5 text-emerald-700" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4 text-sm">
            <div className="flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-blue-700 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-1">
                <p className="font-semibold text-slate-900">Protected Role Governance</p>
                <p className="text-slate-600 leading-relaxed">
                  New registrations always receive the Company role. Administrator privileges are
                  managed strictly server-side in Supabase and cannot be self-assigned.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 pt-3 border-t border-slate-100">
              <Mail className="w-5 h-5 text-blue-700 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-1">
                <p className="font-semibold text-slate-900">Email Verification Required</p>
                <p className="text-slate-600 leading-relaxed">
                  Use your corporate email address so our secretariat can verify domain ownership
                  during company onboarding.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Auth Form Card */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-6 sm:p-8">
          <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-md mb-6" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signin'}
              onClick={() => {
                setMode('signin');
                setError(null);
                setInfoMessage(null);
              }}
              className={`py-2 text-sm font-semibold rounded transition-colors cursor-pointer ${
                mode === 'signin'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signup'}
              onClick={() => {
                setMode('signup');
                setError(null);
                setInfoMessage(null);
              }}
              className={`py-2 text-sm font-semibold rounded transition-colors cursor-pointer ${
                mode === 'signup'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Create Company Account
            </button>
          </div>

          {verificationSentTo && (
            <div
              role="status"
              className="mb-6 border border-emerald-200 bg-emerald-50 rounded-md p-4 space-y-3 text-sm"
            >
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                <div className="space-y-1">
                  <p className="font-semibold text-emerald-950">Verify your email address</p>
                  <p className="text-emerald-900 leading-relaxed">
                    {sandboxNewUserId
                      ? `Preview account created for ${verificationSentTo}. Click below to simulate clicking your email confirmation link.`
                      : `We sent a confirmation link to ${verificationSentTo}. Open that link to verify your email, then return here to sign in and complete your company profile.`}
                  </p>
                </div>
              </div>
              {sandboxNewUserId ? (
                <button
                  type="button"
                  onClick={handleSandboxVerifyAndContinue}
                  className="px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded transition-colors cursor-pointer"
                >
                  Verify Email &amp; Continue to Company Portal
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleResendVerification}
                  disabled={resending}
                  className="px-3.5 py-1.5 text-xs font-semibold text-emerald-900 bg-white border border-emerald-300 rounded hover:bg-emerald-100 transition-colors disabled:opacity-60 cursor-pointer"
                >
                  {resending ? 'Sending...' : 'Resend Verification Email'}
                </button>
              )}
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="mb-5 border border-red-200 bg-red-50 text-red-900 text-sm rounded-md p-3.5"
            >
              {error}
            </div>
          )}

          {infoMessage && (
            <div
              role="status"
              className="mb-5 border border-blue-200 bg-blue-50 text-blue-900 text-sm rounded-md p-3.5"
            >
              {infoMessage}
            </div>
          )}

          {mode === 'signin' ? (
            <form onSubmit={handleSignIn} className="space-y-4" noValidate>
              <div>
                <label htmlFor="signin-email" className="block text-sm font-medium text-slate-800 mb-1.5">
                  Email address
                </label>
                <input
                  id="signin-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="company@acme-industrial.demo"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
                />
              </div>

              <div>
                <label htmlFor="signin-password" className="block text-sm font-medium text-slate-800 mb-1.5">
                  Password
                </label>
                <input
                  id="signin-password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-slate-900 hover:bg-blue-800 rounded-md transition-colors disabled:opacity-50 cursor-pointer"
              >
                {submitting ? 'Signing in...' : 'Sign In'}
              </button>

              <p className="text-xs text-slate-500 pt-2">
                Use your company account to manage corporate verification and event sponsorship
                submissions.
              </p>
            </form>
          ) : (
            <form onSubmit={handleSignUp} className="space-y-4" noValidate>
              <div>
                <label htmlFor="signup-name" className="block text-sm font-medium text-slate-800 mb-1.5">
                  Primary Contact Full Name
                </label>
                <input
                  id="signup-name"
                  type="text"
                  autoComplete="name"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Alex Morgan"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
                />
              </div>

              <div>
                <label htmlFor="signup-email" className="block text-sm font-medium text-slate-800 mb-1.5">
                  Business Email Address
                </label>
                <input
                  id="signup-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="talent@yourcompany.com"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="signup-password" className="block text-sm font-medium text-slate-800 mb-1.5">
                    Password
                  </label>
                  <input
                    id="signup-password"
                    type="password"
                    autoComplete="new-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min. 8 characters"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
                  />
                </div>
                <div>
                  <label htmlFor="signup-confirm" className="block text-sm font-medium text-slate-800 mb-1.5">
                    Confirm Password
                  </label>
                  <input
                    id="signup-confirm"
                    type="password"
                    autoComplete="new-password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repeat password"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-slate-900 hover:bg-blue-800 rounded-md transition-colors disabled:opacity-50 cursor-pointer"
              >
                {submitting ? 'Creating account...' : 'Create Company Account'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
