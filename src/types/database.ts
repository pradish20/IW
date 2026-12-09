export type UserRole = 'company' | 'admin';

export type VerificationStatus = 'pending' | 'verified' | 'needs_changes' | 'rejected';

export type SubmissionStatus = 'submitted' | 'under_review' | 'approved' | 'declined' | 'fulfilled';

export type CommitmentType = 'confirmed_pledge' | 'conditional_grant' | 'in_kind_plus_cash';

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

export interface PendingChangeRequest {
  legal_name?: string;
  trading_name?: string;
  contact_person?: string;
  contact_title?: string;
  business_email?: string;
  phone?: string;
  website?: string;
  industry?: string;
  registration_number?: string;
  tax_id?: string;
  country?: string;
  city?: string;
  address?: string;
  company_size?: string;
  description?: string;
}

export interface Company {
  id: string;
  owner_user_id: string;
  legal_name: string;
  trading_name: string | null;
  contact_person: string;
  contact_title: string | null;
  business_email: string;
  phone: string;
  website: string | null;
  industry: string;
  registration_number: string | null;
  tax_id: string | null;
  country: string;
  city: string | null;
  address: string | null;
  company_size: string | null;
  description: string | null;
  verification_status: VerificationStatus;
  review_notes: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  pending_change_request: PendingChangeRequest | null;
  change_request_reason: string | null;
  change_requested_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface CompanyDocument {
  id: string;
  company_id: string;
  uploaded_by: string;
  document_type: string;
  file_name: string;
  file_path: string;
  file_size: number | null;
  mime_type: string | null;
  created_at: string;
}

export interface EventCycle {
  id: string;
  year: number;
  title: string;
  location: string;
  event_dates: string;
  submission_deadline: string | null;
  is_active: boolean;
  description: string | null;
  created_at: string;
}

export interface SponsorshipPackage {
  id: string;
  slug: string;
  name: string;
  tier_order: number;
  suggested_amount: number;
  currency: string;
  summary: string;
  benefits: string[];
  booth_specs: string | null;
  is_active: boolean;
  updated_at: string;
}

export interface CompanySnapshot {
  legal_name: string;
  trading_name?: string | null;
  contact_person: string;
  contact_title?: string | null;
  business_email: string;
  phone: string;
  website?: string | null;
  industry: string;
  registration_number?: string | null;
  tax_id?: string | null;
  country: string;
  city?: string | null;
}

export interface SponsorshipSubmission {
  id: string;
  company_id: string;
  submitted_by: string;
  event_cycle_id: string | null;
  event_year: number;
  package_id: string | null;
  package_name: string;
  funding_amount: number;
  currency: string;
  commitment_type: CommitmentType;
  notes: string | null;
  company_snapshot: CompanySnapshot;
  status: SubmissionStatus;
  admin_notes: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
  company?: Company;
  submission_documents?: SubmissionDocument[];
}

export interface SubmissionDocument {
  id: string;
  submission_id: string;
  company_id: string;
  file_name: string;
  file_path: string;
  file_size: number | null;
  mime_type: string | null;
  created_at: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  organization: string | null;
  email: string;
  inquiry_type: string;
  message: string;
  status: 'new' | 'replied' | 'archived';
  created_at: string;
}
