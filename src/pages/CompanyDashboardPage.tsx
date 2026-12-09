import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Building2,
  CheckCircle2,
  Download,
  FileText,
  Mail,
  Pencil,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  SubmissionStatusLabel,
  VerificationStatusLabel,
  formatCurrency,
  formatDate,
} from '../components/StatusLabels';
import { useAuth } from '../context/AuthContext';
import { COMPANY_SIZE_OPTIONS, INDUSTRY_OPTIONS } from '../data/defaultCatalog';
import { supabase } from '../lib/supabase';
import {
  type CompanyFormInput,
  deleteCompanyDocument,
  fetchCompanyDocuments,
  fetchCompanySubmissions,
  getSignedDocumentUrl,
  sanitizeExternalUrl,
  submitCompanyChangeRequest,
  uploadCompanyDocument,
  upsertCompanyProfile,
} from '../services/iwService';
import { previewVerifyEmail } from '../services/previewStore';
import type { CompanyDocument, SponsorshipSubmission } from '../types/database';

const EMPTY_FORM: CompanyFormInput = {
  legal_name: '',
  trading_name: '',
  contact_person: '',
  contact_title: '',
  business_email: '',
  phone: '',
  website: '',
  industry: INDUSTRY_OPTIONS[0],
  registration_number: '',
  tax_id: '',
  country: 'India',
  city: '',
  address: '',
  company_size: COMPANY_SIZE_OPTIONS[1],
  description: '',
};

export function CompanyDashboardPage() {
  const { user, profile, company, isEmailVerified, isSandboxMode, refreshAccount } = useAuth();

  const [documents, setDocuments] = useState<CompanyDocument[]>([]);
  const [submissions, setSubmissions] = useState<SponsorshipSubmission[]>([]);
  const [loadingRecords, setLoadingRecords] = useState(false);

  const [editingProfile, setEditingProfile] = useState(false);
  const [editModeType, setEditModeType] = useState<'direct_rereview' | 'change_request'>('direct_rereview');
  const [changeReason, setChangeReason] = useState('');
  const [form, setForm] = useState<CompanyFormInput>(EMPTY_FORM);

  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [docType, setDocType] = useState('business_registration');
  const [resendingEmail, setResendingEmail] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const loadCompanyRecords = useCallback(async (companyId: string) => {
    setLoadingRecords(true);
    try {
      const [docs, subs] = await Promise.all([
        fetchCompanyDocuments(companyId),
        fetchCompanySubmissions(companyId),
      ]);
      setDocuments(docs);
      setSubmissions(subs);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load company records.');
    } finally {
      setLoadingRecords(false);
    }
  }, []);

  useEffect(() => {
    if (company) {
      setForm({
        legal_name: company.legal_name,
        trading_name: company.trading_name ?? '',
        contact_person: company.contact_person,
        contact_title: company.contact_title ?? '',
        business_email: company.business_email,
        phone: company.phone,
        website: company.website ?? '',
        industry: company.industry,
        registration_number: company.registration_number ?? '',
        tax_id: company.tax_id ?? '',
        country: company.country,
        city: company.city ?? '',
        address: company.address ?? '',
        company_size: company.company_size ?? COMPANY_SIZE_OPTIONS[1],
        description: company.description ?? '',
      });
      loadCompanyRecords(company.id);
    } else if (user) {
      setForm({
        ...EMPTY_FORM,
        contact_person: profile?.full_name || '',
        business_email: user.email || '',
      });
    }
  }, [company, user, profile, loadCompanyRecords]);

  const handleResendVerification = async () => {
    if (isSandboxMode && user) {
      previewVerifyEmail(user.id);
      await refreshAccount();
      setSuccessMsg(`Email verified for ${user.email} in Preview Sandbox Mode.`);
      return;
    }
    if (!supabase || !user?.email) return;
    setResendingEmail(true);
    setError(null);
    try {
      const { error: resendErr } = await supabase.auth.resend({
        type: 'signup',
        email: user.email,
        options: { emailRedirectTo: `${window.location.origin}/dashboard` },
      });
      if (resendErr) throw resendErr;
      setSuccessMsg(`Verification email sent to ${user.email}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to resend verification email.');
    } finally {
      setResendingEmail(false);
    }
  };

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setError(null);
    setSuccessMsg(null);

    if (
      !form.legal_name.trim() ||
      !form.contact_person.trim() ||
      !form.business_email.trim() ||
      !form.phone.trim() ||
      !form.industry.trim() ||
      !form.country.trim()
    ) {
      setError('Please complete all required company fields marked with *.');
      return;
    }

    if (form.website && !sanitizeExternalUrl(form.website)) {
      setError('Website URL must start with http:// or https:// (or be a valid domain).');
      return;
    }

    setSavingProfile(true);
    try {
      if (company && company.verification_status === 'verified' && editModeType === 'change_request') {
        if (!changeReason.trim()) {
          setError('Please describe the reason for your requested company profile changes.');
          setSavingProfile(false);
          return;
        }
        await submitCompanyChangeRequest(company.id, form, changeReason);
        await refreshAccount();
        setEditingProfile(false);
        setChangeReason('');
        setSuccessMsg(
          'Your profile change request has been submitted to the administrator queue. Your verified status and past sponsorship history remain intact until reviewed.'
        );
      } else {
        await upsertCompanyProfile(user.id, form, company?.id);
        await refreshAccount();
        setEditingProfile(false);
        setSuccessMsg(
          company
            ? 'Company profile updated and queued for verification review.'
            : 'Company profile created and submitted for administrator verification.'
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save company profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !company || !user) return;
    setError(null);
    setSuccessMsg(null);
    setUploadingDoc(true);
    try {
      await uploadCompanyDocument(company.id, user.id, file, docType);
      await loadCompanyRecords(company.id);
      setSuccessMsg(`Uploaded "${file.name}" for verification review.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'File upload failed.');
    } finally {
      setUploadingDoc(false);
      e.target.value = '';
    }
  };

  const handleDeleteDoc = async (doc: CompanyDocument) => {
    if (!company) return;
    setError(null);
    try {
      await deleteCompanyDocument(doc);
      await loadCompanyRecords(company.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete document.');
    }
  };

  const handleDownloadFile = async (filePath: string) => {
    setError(null);
    try {
      const signedUrl = await getSignedDocumentUrl(filePath);
      const link = document.createElement('a');
      link.href = signedUrl;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.click();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to open document.');
    }
  };

  const showForm = !company || editingProfile;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header Row */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-6">
        <div className="space-y-1">
          <p className="text-xs font-mono text-slate-500">
            Account: {user?.email} · Role: {profile?.role ?? 'company'}
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            {company ? company.legal_name : 'Company Onboarding & Portal'}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {company && <VerificationStatusLabel status={company.verification_status} />}
          {company?.verification_status === 'verified' && (
            <Link
              to="/submit-sponsorship"
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-slate-900 hover:bg-blue-800 rounded-md transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>New Sponsorship Submission</span>
            </Link>
          )}
        </div>
      </div>

      {/* Email Verification Gate */}
      {!isEmailVerified && (
        <div
          role="alert"
          className="border border-amber-300 bg-amber-50 rounded-lg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="flex items-start gap-3">
            <Mail className="w-5 h-5 text-amber-800 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="text-sm space-y-1">
              <p className="font-semibold text-slate-900">Email verification pending</p>
              <p className="text-slate-700">
                Please verify your email address ({user?.email}) via the confirmation link sent to
                your inbox before submitting or verifying a company profile.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleResendVerification}
            disabled={resendingEmail}
            className="px-4 py-2 text-xs font-semibold text-slate-900 bg-white border border-amber-300 hover:bg-amber-100 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isSandboxMode
              ? 'Verify Email Now (Sandbox)'
              : resendingEmail
              ? 'Sending...'
              : 'Resend Verification Email'}
          </button>
        </div>
      )}

      {error && (
        <div role="alert" className="border border-red-200 bg-red-50 text-red-900 text-sm rounded-md p-4">
          {error}
        </div>
      )}

      {successMsg && (
        <div role="status" className="border border-emerald-200 bg-emerald-50 text-emerald-950 text-sm rounded-md p-4 flex items-center gap-2.5">
          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Administrator Review Feedback Notice */}
      {company && (company.review_notes || company.verification_status !== 'verified') && (
        <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertCircle
              className={`w-5 h-5 shrink-0 mt-0.5 ${
                company.verification_status === 'verified'
                  ? 'text-emerald-700'
                  : company.verification_status === 'rejected'
                  ? 'text-red-700'
                  : 'text-amber-700'
              }`}
              aria-hidden="true"
            />
            <div className="text-sm space-y-1">
              <p className="font-semibold text-slate-900">
                {company.verification_status === 'pending' &&
                  'Your company profile is queued for administrator verification'}
                {company.verification_status === 'needs_changes' &&
                  'Administrator requested updates before approval'}
                {company.verification_status === 'rejected' &&
                  'Company verification was declined'}
                {company.verification_status === 'verified' && 'Verification Notes'}
              </p>
              {company.review_notes ? (
                <p className="text-slate-700">Review note: {company.review_notes}</p>
              ) : (
                <p className="text-slate-600">
                  Once approved, your company details are saved permanently and reused across every
                  future sponsorship cycle.
                </p>
              )}
              {company.pending_change_request && (
                <p className="text-blue-800 font-medium pt-1">
                  Pending profile change request submitted {formatDate(company.change_requested_at)} — awaiting admin review.
                </p>
              )}
            </div>
          </div>

          {company.verification_status === 'needs_changes' && !editingProfile && (
            <button
              type="button"
              onClick={() => {
                setEditModeType('direct_rereview');
                setEditingProfile(true);
              }}
              className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-blue-800 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
            >
              Edit &amp; Resubmit Profile
            </button>
          )}
        </div>
      )}

      {/* Company Profile Form OR Saved Profile Summary */}
      {showForm ? (
        <section className="bg-white border border-slate-200 rounded-lg p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200 mb-6">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                {company ? 'Update Company Profile' : 'Register Company Details for Verification'}
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                {company
                  ? 'Editing legal identity, registration number, tax ID, email, industry, or website triggers administrator re-review while preserving past sponsorship records.'
                  : 'Complete these details once. After verification, future sponsorship submissions automatically reuse this saved profile.'}
              </p>
            </div>
            {company && (
              <button
                type="button"
                onClick={() => setEditingProfile(false)}
                className="px-4 py-2 text-sm font-medium text-slate-700 border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap self-start cursor-pointer"
              >
                Cancel
              </button>
            )}
          </div>

          {company?.verification_status === 'verified' && (
            <div className="mb-6 p-4 bg-slate-50 border border-slate-200 rounded-md space-y-3">
              <p className="text-sm font-semibold text-slate-900">How would you like to submit these changes?</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setEditModeType('change_request')}
                  className={`text-left p-3.5 rounded-md border text-sm transition-colors cursor-pointer ${
                    editModeType === 'change_request'
                      ? 'bg-white border-blue-700 ring-1 ring-blue-700'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <p className="font-semibold text-slate-900">Request Admin Change Review</p>
                  <p className="text-xs text-slate-600 mt-1">
                    Propose edits for admin approval while keeping current verified status active.
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setEditModeType('direct_rereview')}
                  className={`text-left p-3.5 rounded-md border text-sm transition-colors cursor-pointer ${
                    editModeType === 'direct_rereview'
                      ? 'bg-white border-blue-700 ring-1 ring-blue-700'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <p className="font-semibold text-slate-900">Update Immediately &amp; Re-Verify</p>
                  <p className="text-xs text-slate-600 mt-1">
                    Save changes right away; core field changes mark the profile Pending Review.
                  </p>
                </button>
              </div>
              {editModeType === 'change_request' && (
                <div>
                  <label htmlFor="change-reason" className="block text-xs font-medium text-slate-700 mb-1">
                    Reason for requested changes *
                  </label>
                  <input
                    id="change-reason"
                    type="text"
                    value={changeReason}
                    onChange={(e) => setChangeReason(e.target.value)}
                    placeholder="e.g., Corporate entity renamed following merger; updated tax ID."
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
                  />
                </div>
              )}
            </div>
          )}

          <form onSubmit={handleProfileSubmit} className="space-y-6" noValidate>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label htmlFor="legal-name" className="block text-sm font-medium text-slate-800 mb-1.5">
                  Legal Company Name *
                </label>
                <input
                  id="legal-name"
                  type="text"
                  required
                  value={form.legal_name}
                  onChange={(e) => setForm({ ...form, legal_name: e.target.value })}
                  placeholder="Acme Heavy Industries Inc."
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-md"
                />
              </div>

              <div>
                <label htmlFor="trading-name" className="block text-sm font-medium text-slate-800 mb-1.5">
                  Trading / Brand Name
                </label>
                <input
                  id="trading-name"
                  type="text"
                  value={form.trading_name}
                  onChange={(e) => setForm({ ...form, trading_name: e.target.value })}
                  placeholder="Acme Industrial"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-md"
                />
              </div>

              <div>
                <label htmlFor="contact-person" className="block text-sm font-medium text-slate-800 mb-1.5">
                  Primary Contact Person *
                </label>
                <input
                  id="contact-person"
                  type="text"
                  required
                  value={form.contact_person}
                  onChange={(e) => setForm({ ...form, contact_person: e.target.value })}
                  placeholder="Alex Morgan"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-md"
                />
              </div>

              <div>
                <label htmlFor="contact-title" className="block text-sm font-medium text-slate-800 mb-1.5">
                  Contact Role / Title
                </label>
                <input
                  id="contact-title"
                  type="text"
                  value={form.contact_title}
                  onChange={(e) => setForm({ ...form, contact_title: e.target.value })}
                  placeholder="VP of Technical Talent Acquisition"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-md"
                />
              </div>

              <div>
                <label htmlFor="business-email" className="block text-sm font-medium text-slate-800 mb-1.5">
                  Business Email *
                </label>
                <input
                  id="business-email"
                  type="email"
                  required
                  value={form.business_email}
                  onChange={(e) => setForm({ ...form, business_email: e.target.value })}
                  placeholder="sponsorships@company.com"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-md"
                />
              </div>

              <div>
                <label htmlFor="phone" className="block text-sm font-medium text-slate-800 mb-1.5">
                  Business Telephone *
                </label>
                <input
                  id="phone"
                  type="tel"
                  required
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="+91 98765 43210"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-md"
                />
              </div>

              <div>
                <label htmlFor="website" className="block text-sm font-medium text-slate-800 mb-1.5">
                  Corporate Website
                </label>
                <input
                  id="website"
                  type="url"
                  value={form.website}
                  onChange={(e) => setForm({ ...form, website: e.target.value })}
                  placeholder="https://www.company.com"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-md"
                />
              </div>

              <div>
                <label htmlFor="industry" className="block text-sm font-medium text-slate-800 mb-1.5">
                  Primary Industry Sector *
                </label>
                <select
                  id="industry"
                  value={form.industry}
                  onChange={(e) => setForm({ ...form, industry: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-md bg-white"
                >
                  {INDUSTRY_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="reg-number" className="block text-sm font-medium text-slate-800 mb-1.5">
                  Business Registration / Company Number
                </label>
                <input
                  id="reg-number"
                  type="text"
                  value={form.registration_number}
                  onChange={(e) => setForm({ ...form, registration_number: e.target.value })}
                  placeholder="CIN / GSTIN / Registration ID"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-md font-mono"
                />
              </div>

              <div>
                <label htmlFor="tax-id" className="block text-sm font-medium text-slate-800 mb-1.5">
                  Tax / VAT Identification Number
                </label>
                <input
                  id="tax-id"
                  type="text"
                  value={form.tax_id}
                  onChange={(e) => setForm({ ...form, tax_id: e.target.value })}
                  placeholder="Optional VAT / EIN"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-md font-mono"
                />
              </div>

              <div>
                <label htmlFor="country" className="block text-sm font-medium text-slate-800 mb-1.5">
                  Country *
                </label>
                <input
                  id="country"
                  type="text"
                  required
                  value={form.country}
                  onChange={(e) => setForm({ ...form, country: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-md"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="city" className="block text-sm font-medium text-slate-800 mb-1.5">
                    City
                  </label>
                  <input
                    id="city"
                    type="text"
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    placeholder="Hosur"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label htmlFor="company-size" className="block text-sm font-medium text-slate-800 mb-1.5">
                    Workforce Size
                  </label>
                  <select
                    id="company-size"
                    value={form.company_size}
                    onChange={(e) => setForm({ ...form, company_size: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-md bg-white"
                  >
                    {COMPANY_SIZE_OPTIONS.map((size) => (
                      <option key={size} value={size}>
                        {size}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div>
              <label htmlFor="address" className="block text-sm font-medium text-slate-800 mb-1.5">
                Registered Street Address
              </label>
              <input
                id="address"
                type="text"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                placeholder="Registered office street address"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-md"
              />
            </div>

            <div>
              <label htmlFor="description" className="block text-sm font-medium text-slate-800 mb-1.5">
                Company Overview &amp; Hiring Focus
              </label>
              <textarea
                id="description"
                rows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Briefly describe your industrial operations and engineering/apprenticeship roles."
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-md"
              />
            </div>

            <div className="pt-2 flex items-center gap-4">
              <button
                type="submit"
                disabled={savingProfile || !isEmailVerified}
                className="px-6 py-2.5 text-sm font-semibold text-white bg-slate-900 hover:bg-blue-800 rounded-md transition-colors disabled:opacity-50 cursor-pointer"
              >
                {savingProfile
                  ? 'Saving...'
                  : company
                  ? editModeType === 'change_request' && company.verification_status === 'verified'
                    ? 'Submit Change Request'
                    : 'Save & Submit for Review'
                  : 'Submit Company Profile for Verification'}
              </button>
              {!isEmailVerified && (
                <span className="text-xs text-amber-800">
                  Verify your email address first to submit.
                </span>
              )}
            </div>
          </form>
        </section>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Saved Company Details */}
          <section className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-6 sm:p-8 space-y-6">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <div className="flex items-center gap-2.5">
                <Building2 className="w-5 h-5 text-blue-700" aria-hidden="true" />
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Saved Company Profile</h2>
                  <p className="text-xs text-slate-500">
                    Automatically reused across sponsorship submissions
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditModeType(
                    company.verification_status === 'verified' ? 'change_request' : 'direct_rereview'
                  );
                  setEditingProfile(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {company.verification_status === 'verified' ? 'Request Changes' : 'Edit Profile'}
                </span>
              </button>
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 text-sm">
              <div>
                <dt className="text-xs text-slate-500">Legal Company Name</dt>
                <dd className="font-semibold text-slate-900 mt-0.5">{company.legal_name}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Primary Contact</dt>
                <dd className="font-medium text-slate-900 mt-0.5">
                  {company.contact_person}
                  {company.contact_title ? ` · ${company.contact_title}` : ''}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Business Email</dt>
                <dd className="text-slate-800 mt-0.5">{company.business_email}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Phone</dt>
                <dd className="font-mono text-slate-800 mt-0.5 tabular-nums">{company.phone}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Industry</dt>
                <dd className="text-slate-800 mt-0.5">{company.industry}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Website</dt>
                <dd className="text-slate-800 mt-0.5">
                  {company.website ? (
                    <a
                      href={sanitizeExternalUrl(company.website) ?? '#'}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-700 hover:underline break-all"
                    >
                      {company.website}
                    </a>
                  ) : (
                    '—'
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Registration Number</dt>
                <dd className="font-mono text-slate-800 mt-0.5">{company.registration_number || '—'}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Tax / VAT ID</dt>
                <dd className="font-mono text-slate-800 mt-0.5">{company.tax_id || '—'}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs text-slate-500">Headquarters Location</dt>
                <dd className="text-slate-800 mt-0.5">
                  {[company.address, company.city, company.country].filter(Boolean).join(', ')}
                </dd>
              </div>
            </dl>
          </section>

          {/* Supporting Verification Documents */}
          <section className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-6 sm:p-8 space-y-5">
            <div className="border-b border-slate-200 pb-4">
              <h2 className="text-lg font-bold text-slate-900">Verification Documents</h2>
              <p className="text-xs text-slate-500 mt-1">
                PDF, PNG, JPG, or DOCX up to 10 MB stored privately for admin review
              </p>
            </div>

            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row gap-2">
                <select
                  aria-label="Document category"
                  value={docType}
                  onChange={(e) => setDocType(e.target.value)}
                  className="px-3 py-2 text-xs border border-slate-300 rounded-md bg-white"
                >
                  <option value="business_registration">Business Registration</option>
                  <option value="tax_certificate">Tax Certificate</option>
                  <option value="company_profile">Corporate Overview</option>
                  <option value="other">Other Supporting Document</option>
                </select>
                <label className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-blue-800 rounded-md cursor-pointer whitespace-nowrap">
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{uploadingDoc ? 'Uploading...' : 'Upload Document'}</span>
                  <input
                    type="file"
                    accept=".pdf,.png,.jpg,.jpeg,.docx"
                    onChange={handleFileUpload}
                    disabled={uploadingDoc || !isEmailVerified}
                    className="sr-only"
                  />
                </label>
              </div>
            </div>

            {loadingRecords ? (
              <div className="h-24 bg-slate-100 rounded animate-pulse" />
            ) : documents.length === 0 ? (
              <p className="text-sm text-slate-500 py-4">
                No documents uploaded yet. Upload your corporate registration certificate to speed
                up verification.
              </p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {documents.map((doc) => (
                  <li key={doc.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">{doc.file_name}</p>
                      <p className="text-xs text-slate-500">
                        {doc.document_type.replace(/_/g, ' ')} · {formatDate(doc.created_at)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleDownloadFile(doc.file_path)}
                        aria-label={`Download ${doc.file_name}`}
                        className="p-2 text-slate-600 hover:text-blue-700 rounded hover:bg-slate-100 cursor-pointer"
                      >
                        <Download className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteDoc(doc)}
                        aria-label={`Delete ${doc.file_name}`}
                        className="p-2 text-slate-600 hover:text-red-700 rounded hover:bg-slate-100 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}

      {/* Sponsorship Submissions History */}
      {company && (
        <section className="bg-white border border-slate-200 rounded-lg p-6 sm:p-8 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
            <div>
              <h2 className="text-xl font-bold text-slate-900">Sponsorship Submission History</h2>
              <p className="text-sm text-slate-600 mt-0.5">
                All past and active cycle commitments linked to your company profile.
              </p>
            </div>
            {company.verification_status === 'verified' ? (
              <Link
                to="/submit-sponsorship"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 hover:text-blue-800 whitespace-nowrap"
              >
                <span>Submit New Cycle Funding</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            ) : (
              <span className="text-xs text-slate-500">
                Available once company profile is verified
              </span>
            )}
          </div>

          {loadingRecords ? (
            <div className="space-y-3 animate-pulse">
              <div className="h-10 bg-slate-100 rounded" />
              <div className="h-10 bg-slate-100 rounded" />
            </div>
          ) : submissions.length === 0 ? (
            <div className="py-8 text-center space-y-3">
              <FileText className="w-8 h-8 text-slate-400 mx-auto" aria-hidden="true" />
              <p className="text-sm text-slate-600">
                No sponsorship submissions yet.
                {company.verification_status === 'verified'
                  ? ' Submit your first sponsorship commitment using your verified profile.'
                  : ' Once an administrator verifies your company profile, you can submit funding for open event cycles.'}
              </p>
              {company.verification_status === 'verified' && (
                <Link
                  to="/submit-sponsorship"
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-slate-900 hover:bg-blue-800 rounded-md"
                >
                  Submit Sponsorship Funding
                </Link>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                    <th className="py-3 pr-4">Event Year</th>
                    <th className="py-3 pr-4">Package</th>
                    <th className="py-3 pr-4 text-right">Commitment</th>
                    <th className="py-3 pr-4">Status</th>
                    <th className="py-3 pr-4">Submitted</th>
                    <th className="py-3">Notes &amp; Files</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {submissions.map((sub) => (
                    <tr key={sub.id} className="hover:bg-slate-50/70 align-top">
                      <td className="py-3.5 pr-4 font-mono font-medium text-slate-900 tabular-nums">
                        {sub.event_year}
                      </td>
                      <td className="py-3.5 pr-4 font-medium text-slate-900">
                        <div>{sub.package_name}</div>
                        <div className="text-xs text-slate-500 font-normal">
                          {sub.commitment_type.replace(/_/g, ' ')}
                        </div>
                      </td>
                      <td className="py-3.5 pr-4 text-right font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                        {formatCurrency(sub.funding_amount, sub.currency)}
                      </td>
                      <td className="py-3.5 pr-4">
                        <SubmissionStatusLabel status={sub.status} />
                      </td>
                      <td className="py-3.5 pr-4 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {formatDate(sub.created_at)}
                      </td>
                      <td className="py-3.5 text-xs text-slate-600 space-y-1 max-w-xs">
                        {sub.notes && <p className="text-slate-700">{sub.notes}</p>}
                        {sub.admin_notes && (
                          <p className="text-blue-800 font-medium">
                            Secretariat: {sub.admin_notes}
                          </p>
                        )}
                        {sub.submission_documents && sub.submission_documents.length > 0 && (
                          <div className="flex flex-wrap gap-2 pt-1">
                            {sub.submission_documents.map((doc) => (
                              <button
                                key={doc.id}
                                type="button"
                                onClick={() => handleDownloadFile(doc.file_path)}
                                className="inline-flex items-center gap-1 text-blue-700 hover:underline cursor-pointer"
                              >
                                <Download className="w-3 h-3" />
                                <span>{doc.file_name}</span>
                              </button>
                            ))}
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
