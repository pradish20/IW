import { isSupabaseConfigured, requireSupabase, supabase } from '../lib/supabase';
import type {
  CommitmentType,
  Company,
  CompanyDocument,
  CompanySnapshot,
  ContactMessage,
  EventCycle,
  PendingChangeRequest,
  SponsorshipPackage,
  SponsorshipSubmission,
  SubmissionStatus,
  VerificationStatus,
} from '../types/database';
import {
  previewAdminAllCompanies,
  previewAdminAllPackages,
  previewAdminAllSubmissions,
  previewAdminGetContactMessages,
  previewAdminReviewCompany,
  previewAdminSaveEventCycle,
  previewAdminSavePackage,
  previewAdminUpdateContactStatus,
  previewAdminUpdateSubmission,
  previewCreateSubmission,
  previewDeleteCompanyDoc,
  previewGetCompanyDocs,
  previewGetCompanySubmissions,
  previewGetEventCycles,
  previewGetPublicPackages,
  previewGetSignedUrl,
  previewSubmitChangeRequest,
  previewSubmitContactMessage,
  previewUploadCompanyDoc,
  previewUpsertCompany,
} from './previewStore';

const ALLOWED_FILE_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export function sanitizeExternalUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function validateUploadFile(file: File): string | null {
  if (!ALLOWED_FILE_TYPES.has(file.type)) {
    return `Unsupported file type "${file.name}". Allowed formats: PDF, PNG, JPG, or DOCX.`;
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return `File "${file.name}" exceeds the 10 MB upload limit.`;
  }
  return null;
}

function sanitizeFilename(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120);
}

// ============================================================================
// Public Catalog (Packages & Event Cycles)
// ============================================================================
export async function fetchPublicPackages(): Promise<{
  packages: SponsorshipPackage[];
  fromDatabase: boolean;
}> {
  if (!isSupabaseConfigured || !supabase) {
    return { packages: previewGetPublicPackages(), fromDatabase: false };
  }
  const { data, error } = await supabase
    .from('sponsorship_packages')
    .select('*')
    .eq('is_active', true)
    .order('tier_order', { ascending: true });

  if (error || !data || data.length === 0) {
    return { packages: previewGetPublicPackages(), fromDatabase: false };
  }

  return {
    packages: data.map((pkg) => ({
      ...pkg,
      suggested_amount: Number(pkg.suggested_amount),
      benefits: Array.isArray(pkg.benefits) ? pkg.benefits : [],
    })) as SponsorshipPackage[],
    fromDatabase: true,
  };
}

export async function fetchEventCycles(activeOnly = true): Promise<{
  cycles: EventCycle[];
  fromDatabase: boolean;
}> {
  if (!isSupabaseConfigured || !supabase) {
    return { cycles: previewGetEventCycles(activeOnly), fromDatabase: false };
  }
  let query = supabase.from('event_cycles').select('*').order('year', { ascending: true });
  if (activeOnly) {
    query = query.eq('is_active', true);
  }
  const { data, error } = await query;
  if (error || !data || data.length === 0) {
    return { cycles: previewGetEventCycles(activeOnly), fromDatabase: false };
  }
  return { cycles: data as EventCycle[], fromDatabase: true };
}

// ============================================================================
// Company Profile & Verification Documents
// ============================================================================
export interface CompanyFormInput {
  legal_name: string;
  trading_name?: string;
  contact_person: string;
  contact_title?: string;
  business_email: string;
  phone: string;
  website?: string;
  industry: string;
  registration_number?: string;
  tax_id?: string;
  country: string;
  city?: string;
  address?: string;
  company_size?: string;
  description?: string;
}

export async function upsertCompanyProfile(
  userId: string,
  input: CompanyFormInput,
  existingCompanyId?: string
): Promise<Company> {
  if (!isSupabaseConfigured) {
    return previewUpsertCompany(userId, input, existingCompanyId);
  }

  const client = requireSupabase();
  const payload = {
    owner_user_id: userId,
    legal_name: input.legal_name.trim(),
    trading_name: input.trading_name?.trim() || null,
    contact_person: input.contact_person.trim(),
    contact_title: input.contact_title?.trim() || null,
    business_email: input.business_email.trim(),
    phone: input.phone.trim(),
    website: sanitizeExternalUrl(input.website) || null,
    industry: input.industry.trim(),
    registration_number: input.registration_number?.trim() || null,
    tax_id: input.tax_id?.trim() || null,
    country: input.country.trim(),
    city: input.city?.trim() || null,
    address: input.address?.trim() || null,
    company_size: input.company_size?.trim() || null,
    description: input.description?.trim() || null,
  };

  if (existingCompanyId) {
    const { data, error } = await client
      .from('companies')
      .update(payload)
      .eq('id', existingCompanyId)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as Company;
  }

  const { data, error } = await client.from('companies').insert(payload).select().single();
  if (error) throw new Error(error.message);
  return data as Company;
}

export async function submitCompanyChangeRequest(
  companyId: string,
  proposedChanges: PendingChangeRequest,
  reason: string
): Promise<Company> {
  if (!isSupabaseConfigured) {
    return previewSubmitChangeRequest(companyId, proposedChanges, reason);
  }

  const client = requireSupabase();
  const { data, error } = await client
    .from('companies')
    .update({
      pending_change_request: proposedChanges,
      change_request_reason: reason.trim(),
      change_requested_at: new Date().toISOString(),
    })
    .eq('id', companyId)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as Company;
}

export async function uploadCompanyDocument(
  companyId: string,
  userId: string,
  file: File,
  documentType: string
): Promise<CompanyDocument> {
  const validationError = validateUploadFile(file);
  if (validationError) throw new Error(validationError);

  if (!isSupabaseConfigured) {
    return previewUploadCompanyDoc(companyId, userId, file, documentType);
  }

  const client = requireSupabase();
  const path = `${companyId}/company-verification/${crypto.randomUUID()}_${sanitizeFilename(file.name)}`;

  const { error: uploadError } = await client.storage.from('iw-documents').upload(path, file, {
    contentType: file.type,
    upsert: false,
  });
  if (uploadError) throw new Error(uploadError.message);

  const { data, error: rowError } = await client
    .from('company_documents')
    .insert({
      company_id: companyId,
      uploaded_by: userId,
      document_type: documentType,
      file_name: file.name,
      file_path: path,
      file_size: file.size,
      mime_type: file.type,
    })
    .select()
    .single();

  if (rowError) {
    await client.storage.from('iw-documents').remove([path]);
    throw new Error(rowError.message);
  }
  return data as CompanyDocument;
}

export async function fetchCompanyDocuments(companyId: string): Promise<CompanyDocument[]> {
  if (!isSupabaseConfigured) {
    return previewGetCompanyDocs(companyId);
  }

  const client = requireSupabase();
  const { data, error } = await client
    .from('company_documents')
    .select('*')
    .eq('company_id', companyId)
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as CompanyDocument[];
}

export async function deleteCompanyDocument(doc: CompanyDocument): Promise<void> {
  if (!isSupabaseConfigured) {
    previewDeleteCompanyDoc(doc.id);
    return;
  }

  const client = requireSupabase();
  await client.storage.from('iw-documents').remove([doc.file_path]);
  const { error } = await client.from('company_documents').delete().eq('id', doc.id);
  if (error) throw new Error(error.message);
}

export async function getSignedDocumentUrl(filePath: string): Promise<string> {
  if (!isSupabaseConfigured) {
    return previewGetSignedUrl(filePath);
  }

  const client = requireSupabase();
  const { data, error } = await client.storage.from('iw-documents').createSignedUrl(filePath, 300);
  if (error || !data?.signedUrl) {
    throw new Error(error?.message || 'Unable to generate secure download URL.');
  }
  return data.signedUrl;
}

// ============================================================================
// Sponsorship Submissions
// ============================================================================
export async function fetchCompanySubmissions(companyId: string): Promise<SponsorshipSubmission[]> {
  if (!isSupabaseConfigured) {
    return previewGetCompanySubmissions(companyId);
  }

  const client = requireSupabase();
  const { data, error } = await client
    .from('sponsorship_submissions')
    .select('*, submission_documents(*)')
    .eq('company_id', companyId)
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []).map((row) => ({
    ...row,
    funding_amount: Number(row.funding_amount),
  })) as SponsorshipSubmission[];
}

export interface CreateSubmissionInput {
  company: Company;
  userId: string;
  eventCycleId: string | null;
  eventYear: number;
  packageId: string | null;
  packageName: string;
  fundingAmount: number;
  currency: string;
  commitmentType: CommitmentType;
  notes?: string;
  files?: File[];
}

export async function createSponsorshipSubmission(
  input: CreateSubmissionInput
): Promise<SponsorshipSubmission> {
  if (input.company.verification_status !== 'verified') {
    throw new Error('Your company profile must be verified before submitting sponsorship funding.');
  }

  for (const file of input.files ?? []) {
    const err = validateUploadFile(file);
    if (err) throw new Error(err);
  }

  if (!isSupabaseConfigured) {
    return previewCreateSubmission(input);
  }

  const client = requireSupabase();
  const snapshot: CompanySnapshot = {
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
  };

  const { data: submission, error } = await client
    .from('sponsorship_submissions')
    .insert({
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
      company_snapshot: snapshot,
    })
    .select()
    .single();

  if (error) throw new Error(error.message);

  if (input.files && input.files.length > 0) {
    for (const file of input.files) {
      const path = `${input.company.id}/submissions/${submission.id}/${crypto.randomUUID()}_${sanitizeFilename(file.name)}`;
      const { error: uploadErr } = await client.storage.from('iw-documents').upload(path, file, {
        contentType: file.type,
        upsert: false,
      });
      if (uploadErr) {
        throw new Error(`Submission saved, but failed to upload "${file.name}": ${uploadErr.message}`);
      }
      const { error: docErr } = await client.from('submission_documents').insert({
        submission_id: submission.id,
        company_id: input.company.id,
        file_name: file.name,
        file_path: path,
        file_size: file.size,
        mime_type: file.type,
      });
      if (docErr) throw new Error(docErr.message);
    }
  }

  return {
    ...submission,
    funding_amount: Number(submission.funding_amount),
  } as SponsorshipSubmission;
}

// ============================================================================
// Contact Form
// ============================================================================
export async function submitContactMessage(input: {
  name: string;
  organization?: string;
  email: string;
  inquiryType: string;
  message: string;
}): Promise<void> {
  if (!isSupabaseConfigured) {
    previewSubmitContactMessage(input);
    return;
  }

  const client = requireSupabase();
  const { error } = await client.from('contact_messages').insert({
    name: input.name.trim(),
    organization: input.organization?.trim() || null,
    email: input.email.trim(),
    inquiry_type: input.inquiryType,
    message: input.message.trim(),
  });
  if (error) throw new Error(error.message);
}

// ============================================================================
// Administrator Operations (Protected by RLS + public.is_admin())
// ============================================================================
export async function adminFetchAllCompanies(): Promise<Company[]> {
  if (!isSupabaseConfigured) {
    return previewAdminAllCompanies();
  }

  const client = requireSupabase();
  const { data, error } = await client
    .from('companies')
    .select('*')
    .order('updated_at', { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as Company[];
}

export async function adminFetchAllSubmissions(): Promise<SponsorshipSubmission[]> {
  if (!isSupabaseConfigured) {
    return previewAdminAllSubmissions();
  }

  const client = requireSupabase();
  const { data, error } = await client
    .from('sponsorship_submissions')
    .select('*, company:companies(*), submission_documents(*)')
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []).map((row) => ({
    ...row,
    funding_amount: Number(row.funding_amount),
  })) as SponsorshipSubmission[];
}

export async function adminReviewCompany(
  companyId: string,
  adminUserId: string,
  decision: VerificationStatus,
  reviewNotes: string,
  applyPendingChanges = false,
  pendingChanges?: PendingChangeRequest | null
): Promise<Company> {
  if (!isSupabaseConfigured) {
    return previewAdminReviewCompany(
      companyId,
      adminUserId,
      decision,
      reviewNotes,
      applyPendingChanges,
      pendingChanges
    );
  }

  const client = requireSupabase();
  const updates: Record<string, unknown> = {
    verification_status: decision,
    review_notes: reviewNotes.trim() || null,
    reviewed_by: adminUserId,
    reviewed_at: new Date().toISOString(),
  };

  if (applyPendingChanges && pendingChanges) {
    Object.assign(updates, {
      ...pendingChanges,
      pending_change_request: null,
      change_request_reason: null,
      change_requested_at: null,
    });
  } else if (decision === 'verified') {
    updates.pending_change_request = null;
    updates.change_request_reason = null;
    updates.change_requested_at = null;
  }

  const { data, error } = await client
    .from('companies')
    .update(updates)
    .eq('id', companyId)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as Company;
}

export async function adminUpdateSubmissionStatus(
  submissionId: string,
  adminUserId: string,
  status: SubmissionStatus,
  adminNotes: string
): Promise<SponsorshipSubmission> {
  if (!isSupabaseConfigured) {
    return previewAdminUpdateSubmission(submissionId, adminUserId, status, adminNotes);
  }

  const client = requireSupabase();
  const { data, error } = await client
    .from('sponsorship_submissions')
    .update({
      status,
      admin_notes: adminNotes.trim() || null,
      reviewed_by: adminUserId,
      reviewed_at: new Date().toISOString(),
    })
    .eq('id', submissionId)
    .select('*, company:companies(*), submission_documents(*)')
    .single();
  if (error) throw new Error(error.message);
  return {
    ...data,
    funding_amount: Number(data.funding_amount),
  } as SponsorshipSubmission;
}

export async function adminFetchAllPackages(): Promise<SponsorshipPackage[]> {
  if (!isSupabaseConfigured) {
    return previewAdminAllPackages();
  }

  const client = requireSupabase();
  const { data, error } = await client
    .from('sponsorship_packages')
    .select('*')
    .order('tier_order', { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []).map((pkg) => ({
    ...pkg,
    suggested_amount: Number(pkg.suggested_amount),
    benefits: Array.isArray(pkg.benefits) ? pkg.benefits : [],
  })) as SponsorshipPackage[];
}

export async function adminSavePackage(
  pkg: Omit<SponsorshipPackage, 'id' | 'updated_at'> & { id?: string }
): Promise<SponsorshipPackage> {
  if (!isSupabaseConfigured) {
    return previewAdminSavePackage(pkg);
  }

  const client = requireSupabase();
  const payload = {
    slug: pkg.slug.trim(),
    name: pkg.name.trim(),
    tier_order: pkg.tier_order,
    suggested_amount: pkg.suggested_amount,
    currency: pkg.currency,
    summary: pkg.summary.trim(),
    benefits: pkg.benefits,
    booth_specs: pkg.booth_specs?.trim() || null,
    is_active: pkg.is_active,
  };

  if (pkg.id) {
    const { data, error } = await client
      .from('sponsorship_packages')
      .update(payload)
      .eq('id', pkg.id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return { ...data, suggested_amount: Number(data.suggested_amount) } as SponsorshipPackage;
  }

  const { data, error } = await client
    .from('sponsorship_packages')
    .insert(payload)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return { ...data, suggested_amount: Number(data.suggested_amount) } as SponsorshipPackage;
}

export async function adminSaveEventCycle(
  cycle: Omit<EventCycle, 'id' | 'created_at'> & { id?: string }
): Promise<EventCycle> {
  if (!isSupabaseConfigured) {
    return previewAdminSaveEventCycle(cycle);
  }

  const client = requireSupabase();
  const payload = {
    year: cycle.year,
    title: cycle.title.trim(),
    location: cycle.location.trim(),
    event_dates: cycle.event_dates.trim(),
    submission_deadline: cycle.submission_deadline || null,
    is_active: cycle.is_active,
    description: cycle.description?.trim() || null,
  };

  if (cycle.id) {
    const { data, error } = await client
      .from('event_cycles')
      .update(payload)
      .eq('id', cycle.id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as EventCycle;
  }

  const { data, error } = await client
    .from('event_cycles')
    .insert(payload)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as EventCycle;
}

export async function adminFetchContactMessages(): Promise<ContactMessage[]> {
  if (!isSupabaseConfigured) {
    return previewAdminGetContactMessages();
  }

  const client = requireSupabase();
  const { data, error } = await client
    .from('contact_messages')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as ContactMessage[];
}

export async function adminUpdateContactStatus(
  id: string,
  status: 'new' | 'replied' | 'archived'
): Promise<void> {
  if (!isSupabaseConfigured) {
    previewAdminUpdateContactStatus(id, status);
    return;
  }

  const client = requireSupabase();
  const { error } = await client.from('contact_messages').update({ status }).eq('id', id);
  if (error) throw new Error(error.message);
}
