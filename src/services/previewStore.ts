import { DEFAULT_EVENT_CYCLES, DEFAULT_SPONSORSHIP_PACKAGES } from '../data/defaultCatalog';
import type {
  Company,
  CompanyDocument,
  ContactMessage,
  EventCycle,
  PendingChangeRequest,
  Profile,
  SponsorshipPackage,
  SponsorshipSubmission,
  SubmissionDocument,
  SubmissionStatus,
  UserRole,
  VerificationStatus,
} from '../types/database';
import type { CompanyFormInput, CreateSubmissionInput } from './iwService';

export interface SandboxAccount {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  email_confirmed_at: string | null;
  password: string;
}

interface PreviewDatabase {
  currentUserId: string | null;
  accounts: SandboxAccount[];
  companies: Company[];
  companyDocuments: CompanyDocument[];
  eventCycles: EventCycle[];
  packages: SponsorshipPackage[];
  submissions: SponsorshipSubmission[];
  submissionDocuments: SubmissionDocument[];
  contactMessages: ContactMessage[];
  fileDataUrls: Record<string, string>;
}

const STORAGE_KEY = 'iw_industry_world_preview_v1';

export const DEMO_CREDENTIALS = {
  company: {
    email: 'company@acme-industrial.demo',
    password: 'PreviewCompany#2027',
    label: 'Verified Company (Sample Verified Employer)',
  },
  pendingCompany: {
    email: 'onboarding@nordic-turbines.demo',
    password: 'PreviewCompany#2027',
    label: 'Pending Company (Sample Pending Employer)',
  },
} as const;

function createSeedDatabase(): PreviewDatabase {
  const now = '2026-11-15T10:00:00.000Z';
  const companyUserId = 'demo-user-acme';
  const pendingUserId = 'demo-user-nordic';
  const ownerReviewerId = 'website-owner';

  const acmeCompanyId = 'demo-company-acme';
  const nordicCompanyId = 'demo-company-nordic';

  const acmeCompany: Company = {
    id: acmeCompanyId,
    owner_user_id: companyUserId,
    legal_name: 'Sample Verified Employer Pvt. Ltd.',
    trading_name: 'Sample Verified Employer',
    contact_person: 'Alex Morgan',
    contact_title: 'Talent Acquisition Lead',
    business_email: 'company@acme-industrial.demo',
    phone: '+91 90000 00001',
    website: 'https://www.industryworld.in',
    industry: 'Manufacturing & Engineering',
    registration_number: 'SAMPLE-REG-001',
    tax_id: 'SAMPLE-TAX-001',
    country: 'India',
    city: 'Hosur',
    address: 'Sample Industrial Estate, Hosur, Tamil Nadu',
    company_size: '250–999 employees',
    description:
      'Sandbox preview company account pre-verified so you can test repeat sponsorship submissions.',
    verification_status: 'verified',
    review_notes: 'Sandbox preview profile verified for end-to-end testing.',
    reviewed_by: ownerReviewerId,
    reviewed_at: now,
    pending_change_request: null,
    change_request_reason: null,
    change_requested_at: null,
    created_at: now,
    updated_at: now,
  };

  const nordicCompany: Company = {
    id: nordicCompanyId,
    owner_user_id: pendingUserId,
    legal_name: 'Sample Pending Employer Pvt. Ltd.',
    trading_name: 'Sample Pending Employer',
    contact_person: 'Priya Nair',
    contact_title: 'HR Manager',
    business_email: 'onboarding@nordic-turbines.demo',
    phone: '+91 90000 00002',
    website: 'https://www.industryworld.in',
    industry: 'Electrical, Electronics & Automation',
    registration_number: 'SAMPLE-REG-002',
    tax_id: 'SAMPLE-TAX-002',
    country: 'India',
    city: 'Bengaluru',
    address: 'Sample Tech Park, Bengaluru, Karnataka',
    company_size: '50–249 employees',
    description:
      'Sandbox preview company account awaiting administrator verification.',
    verification_status: 'pending',
    review_notes: null,
    reviewed_by: null,
    reviewed_at: null,
    pending_change_request: null,
    change_request_reason: null,
    change_requested_at: null,
    created_at: '2026-12-01T09:15:00.000Z',
    updated_at: '2026-12-01T09:15:00.000Z',
  };

  return {
    currentUserId: null,
    accounts: [
      {
        id: companyUserId,
        email: DEMO_CREDENTIALS.company.email,
        full_name: 'Alex Morgan',
        role: 'company',
        email_confirmed_at: now,
        password: DEMO_CREDENTIALS.company.password,
      },
      {
        id: pendingUserId,
        email: DEMO_CREDENTIALS.pendingCompany.email,
        full_name: 'Priya Nair',
        role: 'company',
        email_confirmed_at: now,
        password: DEMO_CREDENTIALS.pendingCompany.password,
      },
    ],
    companies: [acmeCompany, nordicCompany],
    companyDocuments: [
      {
        id: 'demo-doc-1',
        company_id: acmeCompanyId,
        uploaded_by: companyUserId,
        document_type: 'business_registration',
        file_name: 'sample_registration_certificate.pdf',
        file_path: `${acmeCompanyId}/sample_registration_certificate.pdf`,
        file_size: 245760,
        mime_type: 'application/pdf',
        created_at: now,
      },
      {
        id: 'demo-doc-2',
        company_id: nordicCompanyId,
        uploaded_by: pendingUserId,
        document_type: 'business_registration',
        file_name: 'sample_pending_registration.pdf',
        file_path: `${nordicCompanyId}/sample_pending_registration.pdf`,
        file_size: 312400,
        mime_type: 'application/pdf',
        created_at: '2026-12-01T09:20:00.000Z',
      },
    ],
    eventCycles: DEFAULT_EVENT_CYCLES,
    packages: DEFAULT_SPONSORSHIP_PACKAGES,
    submissions: [
      {
        id: 'demo-sub-2027',
        company_id: acmeCompanyId,
        submitted_by: companyUserId,
        event_cycle_id: DEFAULT_EVENT_CYCLES[0].id,
        event_year: 2027,
        package_id: DEFAULT_SPONSORSHIP_PACKAGES[2].id,
        package_name: DEFAULT_SPONSORSHIP_PACKAGES[2].name,
        funding_amount: 100000,
        currency: 'INR',
        commitment_type: 'confirmed_pledge',
        notes: 'Sample sandbox sponsorship commitment for Mega Job Fair 2027.',
        company_snapshot: {
          legal_name: acmeCompany.legal_name,
          trading_name: acmeCompany.trading_name,
          contact_person: acmeCompany.contact_person,
          contact_title: acmeCompany.contact_title,
          business_email: acmeCompany.business_email,
          phone: acmeCompany.phone,
          website: acmeCompany.website,
          industry: acmeCompany.industry,
          registration_number: acmeCompany.registration_number,
          tax_id: acmeCompany.tax_id,
          country: acmeCompany.country,
          city: acmeCompany.city,
        },
        status: 'approved',
        admin_notes: 'Sample sandbox record approved by administrator.',
        reviewed_by: ownerReviewerId,
        reviewed_at: '2026-11-22T14:30:00.000Z',
        created_at: '2026-11-20T11:00:00.000Z',
        updated_at: '2026-11-22T14:30:00.000Z',
      },
    ],
    submissionDocuments: [],
    contactMessages: [],
    fileDataUrls: {},
  };
}

function readDb(): PreviewDatabase {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seeded = createSeedDatabase();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    return JSON.parse(raw) as PreviewDatabase;
  } catch {
    const seeded = createSeedDatabase();
    return seeded;
  }
}

function writeDb(db: PreviewDatabase): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
}

export function resetPreviewSandbox(): void {
  const seeded = createSeedDatabase();
  writeDb(seeded);
}

export function previewGetCurrentSession(): {
  account: SandboxAccount | null;
  profile: Profile | null;
  company: Company | null;
} {
  const db = readDb();
  const account = db.accounts.find((a) => a.id === db.currentUserId) ?? null;
  if (!account) {
    return { account: null, profile: null, company: null };
  }
  const profile: Profile = {
    id: account.id,
    email: account.email,
    full_name: account.full_name,
    role: account.role,
    created_at: account.email_confirmed_at ?? new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
  const company = db.companies.find((c) => c.owner_user_id === account.id) ?? null;
  return { account, profile, company };
}

export function previewSignIn(email: string, password: string): SandboxAccount {
  const db = readDb();
  const account = db.accounts.find(
    (a) => a.email.toLowerCase() === email.trim().toLowerCase()
  );
  if (!account || account.password !== password) {
    throw new Error('Invalid email or password for Preview Sandbox account.');
  }
  db.currentUserId = account.id;
  writeDb(db);
  return account;
}

export function previewSignUp(
  email: string,
  password: string,
  fullName: string
): SandboxAccount {
  const db = readDb();
  const normalized = email.trim().toLowerCase();
  if (db.accounts.some((a) => a.email.toLowerCase() === normalized)) {
    throw new Error('An account with this email already exists in the sandbox.');
  }
  const newAccount: SandboxAccount = {
    id: `demo-user-${crypto.randomUUID()}`,
    email: normalized,
    full_name: fullName.trim(),
    role: 'company', // Always company on signup
    email_confirmed_at: null,
    password,
  };
  db.accounts.push(newAccount);
  db.currentUserId = newAccount.id;
  writeDb(db);
  return newAccount;
}

export function previewVerifyEmail(userId: string): void {
  const db = readDb();
  const acct = db.accounts.find((a) => a.id === userId);
  if (acct) {
    acct.email_confirmed_at = new Date().toISOString();
    writeDb(db);
  }
}

export function previewSignOut(): void {
  const db = readDb();
  db.currentUserId = null;
  writeDb(db);
}

export function previewGetPublicPackages(): SponsorshipPackage[] {
  const db = readDb();
  return db.packages
    .filter((p) => p.is_active)
    .sort((a, b) => a.tier_order - b.tier_order);
}

export function previewGetEventCycles(activeOnly = true): EventCycle[] {
  const db = readDb();
  return db.eventCycles
    .filter((c) => (activeOnly ? c.is_active : true))
    .sort((a, b) => a.year - b.year);
}

export function previewUpsertCompany(
  userId: string,
  input: CompanyFormInput,
  existingCompanyId?: string
): Company {
  const db = readDb();
  const now = new Date().toISOString();

  if (existingCompanyId) {
    const idx = db.companies.findIndex((c) => c.id === existingCompanyId && c.owner_user_id === userId);
    if (idx === -1) throw new Error('Company profile not found.');
    const prev = db.companies[idx];

    const coreChanged =
      prev.legal_name !== input.legal_name.trim() ||
      (prev.registration_number ?? '') !== (input.registration_number?.trim() ?? '') ||
      (prev.tax_id ?? '') !== (input.tax_id?.trim() ?? '') ||
      prev.business_email !== input.business_email.trim() ||
      prev.industry !== input.industry.trim() ||
      prev.country !== input.country.trim() ||
      (prev.website ?? '') !== (input.website?.trim() ?? '');

    const shouldReReview =
      prev.verification_status === 'needs_changes' ||
      (prev.verification_status === 'verified' && coreChanged);

    const updated: Company = {
      ...prev,
      legal_name: input.legal_name.trim(),
      trading_name: input.trading_name?.trim() || null,
      contact_person: input.contact_person.trim(),
      contact_title: input.contact_title?.trim() || null,
      business_email: input.business_email.trim(),
      phone: input.phone.trim(),
      website: input.website?.trim() || null,
      industry: input.industry.trim(),
      registration_number: input.registration_number?.trim() || null,
      tax_id: input.tax_id?.trim() || null,
      country: input.country.trim(),
      city: input.city?.trim() || null,
      address: input.address?.trim() || null,
      company_size: input.company_size?.trim() || null,
      description: input.description?.trim() || null,
      verification_status: shouldReReview ? 'pending' : prev.verification_status,
      review_notes: shouldReReview && prev.verification_status === 'verified'
        ? 'Core company details were updated and require re-verification.'
        : prev.review_notes,
      updated_at: now,
    };
    db.companies[idx] = updated;
    writeDb(db);
    return updated;
  }

  const created: Company = {
    id: `demo-company-${crypto.randomUUID()}`,
    owner_user_id: userId,
    legal_name: input.legal_name.trim(),
    trading_name: input.trading_name?.trim() || null,
    contact_person: input.contact_person.trim(),
    contact_title: input.contact_title?.trim() || null,
    business_email: input.business_email.trim(),
    phone: input.phone.trim(),
    website: input.website?.trim() || null,
    industry: input.industry.trim(),
    registration_number: input.registration_number?.trim() || null,
    tax_id: input.tax_id?.trim() || null,
    country: input.country.trim(),
    city: input.city?.trim() || null,
    address: input.address?.trim() || null,
    company_size: input.company_size?.trim() || null,
    description: input.description?.trim() || null,
    verification_status: 'pending',
    review_notes: null,
    reviewed_by: null,
    reviewed_at: null,
    pending_change_request: null,
    change_request_reason: null,
    change_requested_at: null,
    created_at: now,
    updated_at: now,
  };
  db.companies.push(created);
  writeDb(db);
  return created;
}

export function previewSubmitChangeRequest(
  companyId: string,
  proposedChanges: PendingChangeRequest,
  reason: string
): Company {
  const db = readDb();
  const idx = db.companies.findIndex((c) => c.id === companyId);
  if (idx === -1) throw new Error('Company not found.');
  db.companies[idx] = {
    ...db.companies[idx],
    pending_change_request: proposedChanges,
    change_request_reason: reason.trim(),
    change_requested_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
  writeDb(db);
  return db.companies[idx];
}

export async function previewUploadCompanyDoc(
  companyId: string,
  userId: string,
  file: File,
  documentType: string
): Promise<CompanyDocument> {
  const db = readDb();
  const path = `${companyId}/company-verification/${crypto.randomUUID()}_${file.name}`;
  const doc: CompanyDocument = {
    id: `demo-doc-${crypto.randomUUID()}`,
    company_id: companyId,
    uploaded_by: userId,
    document_type: documentType,
    file_name: file.name,
    file_path: path,
    file_size: file.size,
    mime_type: file.type,
    created_at: new Date().toISOString(),
  };
  db.companyDocuments.unshift(doc);
  if (file.size <= 1024 * 1024) {
    const dataUrl = await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
      reader.onerror = () => resolve('');
      reader.readAsDataURL(file);
    });
    if (dataUrl) db.fileDataUrls[path] = dataUrl;
  }
  writeDb(db);
  return doc;
}

export function previewGetCompanyDocs(companyId: string): CompanyDocument[] {
  const db = readDb();
  return db.companyDocuments.filter((d) => d.company_id === companyId);
}

export function previewDeleteCompanyDoc(docId: string): void {
  const db = readDb();
  db.companyDocuments = db.companyDocuments.filter((d) => d.id !== docId);
  writeDb(db);
}

export function previewGetSignedUrl(filePath: string): string {
  const db = readDb();
  if (db.fileDataUrls[filePath]) {
    return db.fileDataUrls[filePath];
  }
  const blob = new Blob(
    [`IW Industry World Preview Document\nPath: ${filePath}\nGenerated in Preview Sandbox Mode.`],
    { type: 'text/plain' }
  );
  return URL.createObjectURL(blob);
}

export function previewGetCompanySubmissions(companyId: string): SponsorshipSubmission[] {
  const db = readDb();
  return db.submissions
    .filter((s) => s.company_id === companyId)
    .map((s) => ({
      ...s,
      submission_documents: db.submissionDocuments.filter((d) => d.submission_id === s.id),
    }))
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export function previewCreateSubmission(input: CreateSubmissionInput): SponsorshipSubmission {
  if (input.company.verification_status !== 'verified') {
    throw new Error('Your company profile must be verified before submitting sponsorship funding.');
  }
  const db = readDb();
  const now = new Date().toISOString();
  const subId = `demo-sub-${crypto.randomUUID()}`;
  const created: SponsorshipSubmission = {
    id: subId,
    company_id: input.company.id,
    submitted_by: input.userId,
    event_cycle_id: input.eventCycleId,
    event_year: input.eventYear,
    package_id: input.packageId,
    package_name: input.packageName,
    funding_amount: input.fundingAmount,
    currency: input.currency,
    commitment_type: input.commitmentType,
    notes: input.notes?.trim() || null,
    company_snapshot: {
      legal_name: input.company.legal_name,
      trading_name: input.company.trading_name,
      contact_person: input.company.contact_person,
      contact_title: input.company.contact_title,
      business_email: input.company.business_email,
      phone: input.company.phone,
      website: input.company.website,
      industry: input.company.industry,
      registration_number: input.company.registration_number,
      tax_id: input.company.tax_id,
      country: input.company.country,
      city: input.company.city,
    },
    status: 'submitted',
    admin_notes: null,
    reviewed_by: null,
    reviewed_at: null,
    created_at: now,
    updated_at: now,
  };
  db.submissions.unshift(created);

  for (const file of input.files ?? []) {
    db.submissionDocuments.push({
      id: `demo-subdoc-${crypto.randomUUID()}`,
      submission_id: subId,
      company_id: input.company.id,
      file_name: file.name,
      file_path: `${input.company.id}/submissions/${subId}/${file.name}`,
      file_size: file.size,
      mime_type: file.type,
      created_at: now,
    });
  }

  writeDb(db);
  return created;
}

export function previewSubmitContactMessage(input: {
  name: string;
  organization?: string;
  email: string;
  inquiryType: string;
  message: string;
}): void {
  const db = readDb();
  db.contactMessages.unshift({
    id: `demo-msg-${crypto.randomUUID()}`,
    name: input.name.trim(),
    organization: input.organization?.trim() || null,
    email: input.email.trim(),
    inquiry_type: input.inquiryType,
    message: input.message.trim(),
    status: 'new',
    created_at: new Date().toISOString(),
  });
  writeDb(db);
}

// Admin operations in sandbox mode
export function previewAdminAllCompanies(): Company[] {
  return readDb().companies.sort((a, b) => b.updated_at.localeCompare(a.updated_at));
}

export function previewAdminAllSubmissions(): SponsorshipSubmission[] {
  const db = readDb();
  return db.submissions
    .map((s) => ({
      ...s,
      company: db.companies.find((c) => c.id === s.company_id),
      submission_documents: db.submissionDocuments.filter((d) => d.submission_id === s.id),
    }))
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export function previewAdminReviewCompany(
  companyId: string,
  adminUserId: string,
  decision: VerificationStatus,
  reviewNotes: string,
  applyPendingChanges = false,
  pendingChanges?: PendingChangeRequest | null
): Company {
  const db = readDb();
  const idx = db.companies.findIndex((c) => c.id === companyId);
  if (idx === -1) throw new Error('Company not found.');
  const now = new Date().toISOString();
  const prev = db.companies[idx];

  const updated: Company = {
    ...prev,
    ...(applyPendingChanges && pendingChanges ? pendingChanges : {}),
    verification_status: decision,
    review_notes: reviewNotes.trim() || null,
    reviewed_by: adminUserId,
    reviewed_at: now,
    pending_change_request:
      applyPendingChanges || decision === 'verified' ? null : prev.pending_change_request,
    change_request_reason:
      applyPendingChanges || decision === 'verified' ? null : prev.change_request_reason,
    change_requested_at:
      applyPendingChanges || decision === 'verified' ? null : prev.change_requested_at,
    updated_at: now,
  };
  db.companies[idx] = updated;
  writeDb(db);
  return updated;
}

export function previewAdminUpdateSubmission(
  submissionId: string,
  adminUserId: string,
  status: SubmissionStatus,
  adminNotes: string
): SponsorshipSubmission {
  const db = readDb();
  const idx = db.submissions.findIndex((s) => s.id === submissionId);
  if (idx === -1) throw new Error('Submission not found.');
  const now = new Date().toISOString();
  db.submissions[idx] = {
    ...db.submissions[idx],
    status,
    admin_notes: adminNotes.trim() || null,
    reviewed_by: adminUserId,
    reviewed_at: now,
    updated_at: now,
  };
  writeDb(db);
  return {
    ...db.submissions[idx],
    company: db.companies.find((c) => c.id === db.submissions[idx].company_id),
    submission_documents: db.submissionDocuments.filter((d) => d.submission_id === submissionId),
  };
}

export function previewAdminAllPackages(): SponsorshipPackage[] {
  return readDb().packages.sort((a, b) => a.tier_order - b.tier_order);
}

export function previewAdminSavePackage(
  pkg: Omit<SponsorshipPackage, 'id' | 'updated_at'> & { id?: string }
): SponsorshipPackage {
  const db = readDb();
  const now = new Date().toISOString();
  if (pkg.id) {
    const idx = db.packages.findIndex((p) => p.id === pkg.id);
    if (idx !== -1) {
      db.packages[idx] = { ...db.packages[idx], ...pkg, updated_at: now };
      writeDb(db);
      return db.packages[idx];
    }
  }
  const created: SponsorshipPackage = {
    ...pkg,
    id: `demo-pkg-${crypto.randomUUID()}`,
    updated_at: now,
  };
  db.packages.push(created);
  writeDb(db);
  return created;
}

export function previewAdminSaveEventCycle(
  cycle: Omit<EventCycle, 'id' | 'created_at'> & { id?: string }
): EventCycle {
  const db = readDb();
  const now = new Date().toISOString();
  if (cycle.id) {
    const idx = db.eventCycles.findIndex((c) => c.id === cycle.id);
    if (idx !== -1) {
      db.eventCycles[idx] = { ...db.eventCycles[idx], ...cycle };
      writeDb(db);
      return db.eventCycles[idx];
    }
  }
  const created: EventCycle = {
    ...cycle,
    id: `demo-cycle-${crypto.randomUUID()}`,
    created_at: now,
  };
  db.eventCycles.push(created);
  writeDb(db);
  return created;
}

export function previewAdminGetContactMessages(): ContactMessage[] {
  return readDb().contactMessages;
}

export function previewAdminUpdateContactStatus(
  id: string,
  status: 'new' | 'replied' | 'archived'
): void {
  const db = readDb();
  const msg = db.contactMessages.find((m) => m.id === id);
  if (msg) {
    msg.status = status;
    writeDb(db);
  }
}
