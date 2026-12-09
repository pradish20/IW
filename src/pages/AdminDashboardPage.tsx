import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Building2,
  Calendar,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  Package,
  Plus,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import {
  SubmissionStatusLabel,
  VerificationStatusLabel,
  formatCurrency,
  formatDate,
} from '../components/StatusLabels';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import {
  adminFetchAllCompanies,
  adminFetchAllPackages,
  adminFetchAllSubmissions,
  adminFetchContactMessages,
  adminReviewCompany,
  adminSaveEventCycle,
  adminSavePackage,
  adminUpdateContactStatus,
  adminUpdateSubmissionStatus,
  fetchCompanyDocuments,
  fetchEventCycles,
  getSignedDocumentUrl,
} from '../services/iwService';
import type {
  Company,
  CompanyDocument,
  ContactMessage,
  EventCycle,
  SponsorshipPackage,
  SponsorshipSubmission,
  SubmissionStatus,
  VerificationStatus,
} from '../types/database';

type AdminTab = 'submissions' | 'companies' | 'packages' | 'inquiries';

interface OwnerAuthStatus {
  configuredViaEnv: boolean;
  claimed: boolean;
}

function groupFundingByCurrency(items: SponsorshipSubmission[]): Array<{ currency: string; total: number }> {
  const totals = new Map<string, number>();
  for (const item of items) {
    const cur = (item.currency || 'INR').toUpperCase();
    totals.set(cur, (totals.get(cur) ?? 0) + Number(item.funding_amount || 0));
  }
  return Array.from(totals.entries()).map(([currency, total]) => ({ currency, total }));
}

function escapeCsvCell(value: string | number | null | undefined): string {
  const str = String(value ?? '');
  const neutralized = /^[=+\-@]/.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(neutralized)) {
    return `"${neutralized.replace(/"/g, '""')}"`;
  }
  return neutralized;
}

export function AdminDashboardPage() {
  const {
    user,
    profile,
    loading: authLoading,
    isConfigured,
    isAdmin,
    refreshAccount,
    signOut,
  } = useAuth();

  // In-memory owner session token when running with server.ts owner gate (never stored in localStorage)
  const [ownerToken, setOwnerToken] = useState<string | null>(null);
  const [ownerStatus, setOwnerStatus] = useState<OwnerAuthStatus | null>(null);
  const [gateLoading, setGateLoading] = useState(true);
  const [gateError, setGateError] = useState<string | null>(null);
  const [gateBusy, setGateBusy] = useState(false);

  // Supabase owner sign-in state
  const [supaEmail, setSupaEmail] = useState('');
  const [supaPassword, setSupaPassword] = useState('');

  // Server owner passcode / claim state
  const [passcode, setPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');

  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = (searchParams.get('tab') as AdminTab) || 'submissions';

  const [tab, setTab] = useState<AdminTab>(
    ['submissions', 'companies', 'packages', 'inquiries'].includes(initialTab)
      ? initialTab
      : 'submissions'
  );

  const [companies, setCompanies] = useState<Company[]>([]);
  const [submissions, setSubmissions] = useState<SponsorshipSubmission[]>([]);
  const [packages, setPackages] = useState<SponsorshipPackage[]>([]);
  const [cycles, setCycles] = useState<EventCycle[]>([]);
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Filters
  const [companyFilter, setCompanyFilter] = useState<string>('all');
  const [companySearch, setCompanySearch] = useState('');
  const [submissionFilter, setSubmissionFilter] = useState<string>('all');
  const [submissionYearFilter, setSubmissionYearFilter] = useState<string>('all');
  const [submissionSearch, setSubmissionSearch] = useState('');

  // Selected review drawers
  const [selectedCompany, setSelectedCompany] = useState<Company | null>(null);
  const [selectedCompanyDocs, setSelectedCompanyDocs] = useState<CompanyDocument[]>([]);
  const [companyDecision, setCompanyDecision] = useState<VerificationStatus>('verified');
  const [companyReviewNotes, setCompanyReviewNotes] = useState('');
  const [applyPendingChanges, setApplyPendingChanges] = useState(true);
  const [savingReview, setSavingReview] = useState(false);

  const [selectedSubmission, setSelectedSubmission] = useState<SponsorshipSubmission | null>(null);
  const [submissionStatus, setSubmissionStatus] = useState<SubmissionStatus>('approved');
  const [submissionAdminNotes, setSubmissionAdminNotes] = useState('');
  const [savingSubmission, setSavingSubmission] = useState(false);

  // Package & Cycle editor state
  const [editingPkg, setEditingPkg] = useState<{
    id?: string;
    slug: string;
    name: string;
    tier_order: number;
    suggested_amount: string;
    currency: string;
    summary: string;
    booth_specs: string;
    benefitsText: string;
    is_active: boolean;
  } | null>(null);

  const [newCycle, setNewCycle] = useState({
    year: '2028',
    title: '',
    location: '',
    event_dates: '',
    submission_deadline: '',
    description: '',
    is_active: true,
  });

  // Fetch server-side owner auth status when Supabase is not active
  useEffect(() => {
    if (isConfigured) {
      setGateLoading(false);
      return;
    }

    let active = true;
    setGateLoading(true);
    fetch('/api/admin/auth/status')
      .then(async (res) => {
        if (!res.ok) throw new Error('Unable to reach owner authentication service.');
        return (await res.json()) as OwnerAuthStatus;
      })
      .then((data) => {
        if (active) setOwnerStatus(data);
      })
      .catch((err) => {
        if (active) {
          setGateError(
            err instanceof Error ? err.message : 'Owner authentication service unavailable.'
          );
        }
      })
      .finally(() => {
        if (active) setGateLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isConfigured]);

  const ownerAuthorized = isConfigured ? Boolean(user && isAdmin) : Boolean(ownerToken);

  const loadAll = useCallback(async () => {
    if (!ownerAuthorized) return;
    if (!isConfigured && ownerToken) {
      const verifyRes = await fetch('/api/admin/auth/verify', {
        headers: { Authorization: `Bearer ${ownerToken}` },
      });
      if (!verifyRes.ok) {
        setOwnerToken(null);
        setGateError('Owner session expired. Please authenticate again.');
        return;
      }
    }

    setLoading(true);
    setError(null);
    try {
      const [compList, subList, pkgList, cycleRes, msgList] = await Promise.all([
        adminFetchAllCompanies(),
        adminFetchAllSubmissions(),
        adminFetchAllPackages(),
        fetchEventCycles(false),
        adminFetchContactMessages(),
      ]);
      setCompanies(compList);
      setSubmissions(subList);
      setPackages(pkgList);
      setCycles(cycleRes.cycles);
      setMessages(msgList);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load owner records.');
    } finally {
      setLoading(false);
    }
  }, [ownerAuthorized, isConfigured, ownerToken]);

  useEffect(() => {
    if (ownerAuthorized) {
      loadAll();
    }
  }, [ownerAuthorized, loadAll]);

  const handleSupabaseOwnerSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setGateBusy(true);
    setGateError(null);
    try {
      const { error: authErr } = await supabase.auth.signInWithPassword({
        email: supaEmail.trim(),
        password: supaPassword,
      });
      if (authErr) throw authErr;
      await refreshAccount();
    } catch (err) {
      setGateError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setGateBusy(false);
    }
  };

  const handleClaimOwnerPasscode = async (e: React.FormEvent) => {
    e.preventDefault();
    setGateError(null);
    if (passcode.trim().length < 8) {
      setGateError('Owner passcode must be at least 8 characters.');
      return;
    }
    if (passcode !== confirmPasscode) {
      setGateError('Passcodes do not match.');
      return;
    }
    setGateBusy(true);
    try {
      const res = await fetch('/api/admin/auth/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode }),
      });
      const body = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !body.token) {
        throw new Error(body.error || 'Unable to set owner passcode.');
      }
      setPasscode('');
      setConfirmPasscode('');
      setOwnerStatus({ configuredViaEnv: false, claimed: true });
      setOwnerToken(body.token);
    } catch (err) {
      setGateError(err instanceof Error ? err.message : 'Unable to claim owner access.');
    } finally {
      setGateBusy(false);
    }
  };

  const handleOwnerPasscodeLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setGateError(null);
    setGateBusy(true);
    try {
      const res = await fetch('/api/admin/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode }),
      });
      const body = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !body.token) {
        throw new Error(body.error || 'Invalid owner passcode.');
      }
      setPasscode('');
      setOwnerToken(body.token);
    } catch (err) {
      setGateError(err instanceof Error ? err.message : 'Owner authentication failed.');
    } finally {
      setGateBusy(false);
    }
  };

  const handleLockConsole = async () => {
    if (isConfigured) {
      await signOut();
    } else {
      setOwnerToken(null);
      setCompanies([]);
      setSubmissions([]);
      setMessages([]);
      setSelectedCompany(null);
      setSelectedSubmission(null);
    }
  };

  const switchTab = (next: AdminTab) => {
    setTab(next);
    setSearchParams({ tab: next });
  };

  const openCompanyReview = async (comp: Company) => {
    setSelectedCompany(comp);
    setCompanyDecision(comp.verification_status === 'verified' ? 'verified' : 'verified');
    setCompanyReviewNotes(comp.review_notes || '');
    setApplyPendingChanges(Boolean(comp.pending_change_request));
    try {
      const docs = await fetchCompanyDocuments(comp.id);
      setSelectedCompanyDocs(docs);
    } catch {
      setSelectedCompanyDocs([]);
    }
  };

  const handleSaveCompanyReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCompany || !ownerAuthorized) return;
    if ((companyDecision === 'needs_changes' || companyDecision === 'rejected') && !companyReviewNotes.trim()) {
      setError('Please provide a clear reason or requested changes note when rejecting or requesting changes.');
      return;
    }
    setSavingReview(true);
    setError(null);
    try {
      const reviewerId = user?.id || 'website-owner';
      const updated = await adminReviewCompany(
        selectedCompany.id,
        reviewerId,
        companyDecision,
        companyReviewNotes,
        applyPendingChanges,
        selectedCompany.pending_change_request
      );
      setCompanies((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
      setSelectedCompany(updated);
      setSuccessMsg(`Updated verification status for ${updated.legal_name} to "${updated.verification_status}".`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save verification decision.');
    } finally {
      setSavingReview(false);
    }
  };

  const openSubmissionReview = (sub: SponsorshipSubmission) => {
    setSelectedSubmission(sub);
    setSubmissionStatus(sub.status);
    setSubmissionAdminNotes(sub.admin_notes || '');
  };

  const handleSaveSubmissionReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSubmission || !ownerAuthorized) return;
    setSavingSubmission(true);
    setError(null);
    try {
      const reviewerId = user?.id || 'website-owner';
      const updated = await adminUpdateSubmissionStatus(
        selectedSubmission.id,
        reviewerId,
        submissionStatus,
        submissionAdminNotes
      );
      setSubmissions((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
      setSelectedSubmission(updated);
      setSuccessMsg(`Sponsorship record updated to "${updated.status}".`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update sponsorship status.');
    } finally {
      setSavingSubmission(false);
    }
  };

  const handleOpenSignedFile = async (filePath: string) => {
    try {
      const url = await getSignedDocumentUrl(filePath);
      const link = document.createElement('a');
      link.href = url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.click();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to open file.');
    }
  };

  const handleSavePackage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPkg) return;
    setError(null);
    try {
      const saved = await adminSavePackage({
        id: editingPkg.id,
        slug: editingPkg.slug,
        name: editingPkg.name,
        tier_order: editingPkg.tier_order,
        suggested_amount: Number(editingPkg.suggested_amount) || 0,
        currency: editingPkg.currency,
        summary: editingPkg.summary,
        booth_specs: editingPkg.booth_specs || null,
        benefits: editingPkg.benefitsText
          .split('\n')
          .map((line) => line.trim())
          .filter(Boolean),
        is_active: editingPkg.is_active,
      });
      setPackages((prev) => {
        const exists = prev.some((p) => p.id === saved.id);
        return exists
          ? prev.map((p) => (p.id === saved.id ? saved : p))
          : [...prev, saved].sort((a, b) => a.tier_order - b.tier_order);
      });
      setEditingPkg(null);
      setSuccessMsg(`Saved sponsorship package "${saved.name}".`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save package.');
    }
  };

  const handleAddCycle = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const saved = await adminSaveEventCycle({
        year: Number(newCycle.year),
        title: newCycle.title,
        location: newCycle.location,
        event_dates: newCycle.event_dates,
        submission_deadline: newCycle.submission_deadline || null,
        description: newCycle.description || null,
        is_active: newCycle.is_active,
      });
      setCycles((prev) => [...prev, saved].sort((a, b) => a.year - b.year));
      setNewCycle({
        year: String(saved.year + 1),
        title: '',
        location: '',
        event_dates: '',
        submission_deadline: '',
        description: '',
        is_active: true,
      });
      setSuccessMsg(`Added ${saved.year} event cycle.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save event cycle.');
    }
  };

  const availableYears = useMemo(() => {
    const years = new Set<number>();
    cycles.forEach((c) => years.add(c.year));
    submissions.forEach((s) => years.add(s.event_year));
    return Array.from(years).sort((a, b) => a - b);
  }, [cycles, submissions]);

  const filteredCompanies = useMemo(() => {
    return companies.filter((c) => {
      const matchesFilter =
        companyFilter === 'all'
          ? true
          : companyFilter === 'change_requests'
          ? Boolean(c.pending_change_request)
          : c.verification_status === companyFilter;
      const q = companySearch.trim().toLowerCase();
      const matchesSearch =
        !q ||
        c.legal_name.toLowerCase().includes(q) ||
        c.business_email.toLowerCase().includes(q) ||
        (c.registration_number ?? '').toLowerCase().includes(q);
      return matchesFilter && matchesSearch;
    });
  }, [companies, companyFilter, companySearch]);

  const filteredSubmissions = useMemo(() => {
    return submissions.filter((s) => {
      const matchesStatus = submissionFilter === 'all' || s.status === submissionFilter;
      const matchesYear =
        submissionYearFilter === 'all' || String(s.event_year) === submissionYearFilter;
      const q = submissionSearch.trim().toLowerCase();
      const companyName = s.company?.legal_name || s.company_snapshot?.legal_name || '';
      const contactEmail = s.company?.business_email || s.company_snapshot?.business_email || '';
      const matchesSearch =
        !q ||
        companyName.toLowerCase().includes(q) ||
        contactEmail.toLowerCase().includes(q) ||
        s.package_name.toLowerCase().includes(q) ||
        String(s.event_year).includes(q);
      return matchesStatus && matchesYear && matchesSearch;
    });
  }, [submissions, submissionFilter, submissionYearFilter, submissionSearch]);

  const metrics = useMemo(() => {
    const pendingCompanies = companies.filter(
      (c) => c.verification_status === 'pending' || Boolean(c.pending_change_request)
    ).length;
    const verifiedCompanies = companies.filter((c) => c.verification_status === 'verified').length;

    const approvedList = submissions.filter(
      (s) => s.status === 'approved' || s.status === 'fulfilled'
    );
    const activePipelineList = submissions.filter((s) => s.status !== 'declined');

    const approvedFundingByCurrency = groupFundingByCurrency(approvedList);
    const pipelineFundingByCurrency = groupFundingByCurrency(activePipelineList);

    const pendingSubmissions = submissions.filter(
      (s) => s.status === 'submitted' || s.status === 'under_review'
    ).length;

    return {
      pendingCompanies,
      verifiedCompanies,
      approvedFundingByCurrency,
      pipelineFundingByCurrency,
      pendingSubmissions,
    };
  }, [companies, submissions]);

  const handleExportFundingCsv = () => {
    const headers = [
      'Company Legal Name',
      'Contact Person',
      'Business Email',
      'Phone',
      'Event Year',
      'Package',
      'Funding Amount',
      'Currency',
      'Commitment Type',
      'Status',
      'Notes',
      'Secretariat Notes',
      'Submitted Date',
    ];
    const rows = filteredSubmissions.map((s) => [
      s.company?.legal_name || s.company_snapshot?.legal_name || '',
      s.company?.contact_person || s.company_snapshot?.contact_person || '',
      s.company?.business_email || s.company_snapshot?.business_email || '',
      s.company?.phone || s.company_snapshot?.phone || '',
      s.event_year,
      s.package_name,
      s.funding_amount,
      s.currency,
      s.commitment_type,
      s.status,
      s.notes || '',
      s.admin_notes || '',
      s.created_at,
    ]);
    const csvContent = [headers, ...rows]
      .map((row) => row.map((cell) => escapeCsvCell(cell)).join(','))
      .join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `iw-sponsorship-funding-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // ============================================================================
  // OWNER-ONLY GATE (Self-contained on /admin with zero outbound redirects)
  // ============================================================================
  if ((isConfigured && authLoading) || (!isConfigured && gateLoading)) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20">
        <div className="bg-white border border-slate-200 rounded-lg p-8 space-y-4 animate-pulse">
          <div className="h-6 bg-slate-200 rounded w-1/2" />
          <div className="h-4 bg-slate-100 rounded w-3/4" />
          <div className="h-10 bg-slate-100 rounded w-full" />
        </div>
      </div>
    );
  }

  if (!ownerAuthorized) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 sm:py-24">
        <div className="bg-white border border-slate-200 rounded-lg p-8 space-y-6">
          <div className="space-y-2 border-b border-slate-100 pb-4">
            <div className="inline-flex items-center gap-2 text-xs font-mono font-semibold text-[#12255f]">
              <Lock className="w-4 h-4 text-[#e8242a]" aria-hidden="true" />
              <span>Owner-Only Access</span>
            </div>
            <h1 className="text-2xl font-bold text-slate-900">
              {isConfigured
                ? user && !isAdmin
                  ? 'Owner Authorization Required'
                  : 'Website Owner Sign In'
                : ownerStatus && !ownerStatus.claimed && !ownerStatus.configuredViaEnv
                ? 'Initialize Website Owner Passcode'
                : 'Website Owner Sign In'}
            </h1>
            <p className="text-xs text-slate-600 leading-relaxed">
              Restricted to the IW Industry World website owner for reviewing sponsorship funding, company verifications, packages, and inquiries.
            </p>
          </div>

          {gateError && (
            <div role="alert" className="border border-red-200 bg-red-50 text-red-900 text-xs rounded-md p-3.5">
              {gateError}
            </div>
          )}

          {isConfigured ? (
            user && !isAdmin ? (
              <div className="space-y-4">
                <p className="text-sm text-slate-700 leading-relaxed">
                  Currently signed in as{' '}
                  <span className="font-semibold text-slate-900">{profile?.email || user.email}</span>{' '}
                  with the <span className="font-mono text-xs">{profile?.role || 'company'}</span> role. Only the website owner account can unlock this page.
                </p>
                <button
                  type="button"
                  onClick={handleLockConsole}
                  className="w-full py-2.5 text-sm font-semibold text-white bg-[#12255f] hover:bg-[#1565d8] rounded-md cursor-pointer"
                >
                  Sign Out &amp; Switch Account
                </button>
              </div>
            ) : (
              <form onSubmit={handleSupabaseOwnerSignIn} className="space-y-4">
                <div>
                  <label htmlFor="owner-email" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Owner Email Address
                  </label>
                  <input
                    id="owner-email"
                    type="email"
                    required
                    autoComplete="username"
                    value={supaEmail}
                    onChange={(e) => setSupaEmail(e.target.value)}
                    placeholder="owner@industryworld.in"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label htmlFor="owner-password" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Owner Password
                  </label>
                  <input
                    id="owner-password"
                    type="password"
                    required
                    autoComplete="current-password"
                    value={supaPassword}
                    onChange={(e) => setSupaPassword(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                  />
                </div>
                <button
                  type="submit"
                  disabled={gateBusy}
                  className="w-full py-2.5 text-sm font-semibold text-white bg-[#12255f] hover:bg-[#1565d8] rounded-md cursor-pointer disabled:opacity-50"
                >
                  {gateBusy ? 'Verifying Owner...' : 'Unlock Admin Console'}
                </button>
              </form>
            )
          ) : ownerStatus && !ownerStatus.claimed && !ownerStatus.configuredViaEnv ? (
            <form onSubmit={handleClaimOwnerPasscode} className="space-y-4">
              <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-md p-3 leading-relaxed">
                No owner passcode has been claimed yet. Create a private owner passcode (minimum 8 characters) to lock this console permanently to you. You can also set{' '}
                <code className="font-mono text-[11px] bg-white px-1 py-0.5 rounded border border-slate-200">
                  ADMIN_OWNER_PASSCODE
                </code>{' '}
                in environment secrets.
              </p>
              <div>
                <label htmlFor="claim-passcode" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Create Owner Passcode
                </label>
                <input
                  id="claim-passcode"
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label htmlFor="claim-passcode-confirm" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Confirm Owner Passcode
                </label>
                <input
                  id="claim-passcode-confirm"
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={confirmPasscode}
                  onChange={(e) => setConfirmPasscode(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>
              <button
                type="submit"
                disabled={gateBusy}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 text-sm font-semibold text-white bg-[#12255f] hover:bg-[#1565d8] rounded-md cursor-pointer disabled:opacity-50"
              >
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                <span>{gateBusy ? 'Securing Console...' : 'Set Owner Passcode & Enter'}</span>
              </button>
            </form>
          ) : (
            <form onSubmit={handleOwnerPasscodeLogin} className="space-y-4">
              <div>
                <label htmlFor="owner-passcode" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Owner Passcode
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" aria-hidden="true" />
                  <input
                    id="owner-passcode"
                    type="password"
                    required
                    autoComplete="current-password"
                    value={passcode}
                    onChange={(e) => setPasscode(e.target.value)}
                    placeholder="Enter your private owner passcode"
                    className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-md"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={gateBusy}
                className="w-full py-2.5 text-sm font-semibold text-white bg-[#12255f] hover:bg-[#1565d8] rounded-md cursor-pointer disabled:opacity-50"
              >
                {gateBusy ? 'Verifying...' : 'Unlock Owner Console'}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header & KPIs */}
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
          <div>
            <p className="text-xs font-mono text-blue-700">Owner-Only Secretariat Console</p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              Funding &amp; Operations Dashboard
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 self-start">
            <button
              type="button"
              onClick={loadAll}
              className="px-4 py-2 text-xs font-semibold text-slate-700 border border-slate-300 bg-white hover:bg-slate-50 rounded-md cursor-pointer"
            >
              Refresh Records
            </button>
            <button
              type="button"
              onClick={handleLockConsole}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#12255f] hover:bg-[#1565d8] rounded-md cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Lock Console</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <p className="text-xs text-slate-500">Approved &amp; Fulfilled Funding</p>
            <div className="mt-1 space-y-0.5">
              {metrics.approvedFundingByCurrency.length === 0 ? (
                <p className="text-2xl font-bold font-mono tabular-nums text-slate-900">
                  {formatCurrency(0, 'INR')}
                </p>
              ) : (
                metrics.approvedFundingByCurrency.map((item) => (
                  <p key={item.currency} className="text-xl sm:text-2xl font-bold font-mono tabular-nums text-slate-900">
                    {formatCurrency(item.total, item.currency)}
                  </p>
                ))
              )}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <p className="text-xs text-slate-500">Total Committed Pipeline</p>
            <div className="mt-1 space-y-0.5">
              {metrics.pipelineFundingByCurrency.length === 0 ? (
                <p className="text-2xl font-bold font-mono tabular-nums text-slate-900">
                  {formatCurrency(0, 'INR')}
                </p>
              ) : (
                metrics.pipelineFundingByCurrency.map((item) => (
                  <p key={item.currency} className="text-xl sm:text-2xl font-bold font-mono tabular-nums text-slate-900">
                    {formatCurrency(item.total, item.currency)}
                  </p>
                ))
              )}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <p className="text-xs text-slate-500">Submissions in Queue</p>
            <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
              {metrics.pendingSubmissions}
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <p className="text-xs text-slate-500">Companies Awaiting Review</p>
            <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
              {metrics.pendingCompanies}{' '}
              <span className="text-xs font-sans font-normal text-slate-500">
                ({metrics.verifiedCompanies} verified)
              </span>
            </p>
          </div>
        </div>
      </div>

      {error && (
        <div role="alert" className="border border-red-200 bg-red-50 text-red-900 text-sm rounded-md p-4">
          {error}
        </div>
      )}
      {successMsg && (
        <div role="status" className="border border-emerald-200 bg-emerald-50 text-emerald-950 text-sm rounded-md p-4 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Workspace Navigation Tabs */}
      <div className="flex flex-wrap gap-1 p-1 bg-slate-200/70 rounded-lg w-fit" role="tablist">
        {[
          { id: 'submissions', label: `Funding & Submissions (${submissions.length})`, Icon: Calendar },
          { id: 'companies', label: `Companies (${companies.length})`, Icon: Building2 },
          { id: 'packages', label: 'Packages & Cycles', Icon: Package },
          { id: 'inquiries', label: `Inquiries (${messages.length})`, Icon: Mail },
        ].map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => switchTab(id as AdminTab)}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              tab === id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Icon className="w-4 h-4" aria-hidden="true" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* TAB 1: Funding & Sponsorship Submissions */}
      {tab === 'submissions' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className={`${selectedSubmission ? 'lg:col-span-7' : 'lg:col-span-12'} bg-white border border-slate-200 rounded-lg p-6 space-y-4`}>
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-sm">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" aria-hidden="true" />
                <input
                  type="search"
                  value={submissionSearch}
                  onChange={(e) => setSubmissionSearch(e.target.value)}
                  placeholder="Search company, email, package, or year"
                  className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Filter submissions by cycle year"
                  value={submissionYearFilter}
                  onChange={(e) => setSubmissionYearFilter(e.target.value)}
                  className="px-3 py-2 text-sm border border-slate-300 rounded-md bg-white font-mono"
                >
                  <option value="all">All Cycles</option>
                  {availableYears.map((yr) => (
                    <option key={yr} value={String(yr)}>
                      {yr}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Filter submissions by status"
                  value={submissionFilter}
                  onChange={(e) => setSubmissionFilter(e.target.value)}
                  className="px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
                >
                  <option value="all">All Statuses</option>
                  <option value="submitted">Submitted</option>
                  <option value="under_review">Under Review</option>
                  <option value="approved">Approved</option>
                  <option value="fulfilled">Fulfilled</option>
                  <option value="declined">Declined</option>
                </select>
                <button
                  type="button"
                  onClick={handleExportFundingCsv}
                  disabled={filteredSubmissions.length === 0}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 border border-slate-300 bg-white hover:bg-slate-50 rounded-md cursor-pointer disabled:opacity-50"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-blue-700" aria-hidden="true" />
                  <span>Export CSV</span>
                </button>
              </div>
            </div>

            {loading ? (
              <div className="h-40 bg-slate-100 rounded animate-pulse" />
            ) : filteredSubmissions.length === 0 ? (
              <p className="text-sm text-slate-500 py-8 text-center">No sponsorship funding submissions found.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                      <th className="py-2.5 pr-3">Company &amp; Contact</th>
                      <th className="py-2.5 pr-3">Cycle</th>
                      <th className="py-2.5 pr-3">Package &amp; Type</th>
                      <th className="py-2.5 pr-3 text-right">Funding</th>
                      <th className="py-2.5 pr-3">Status</th>
                      <th className="py-2.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredSubmissions.map((sub) => {
                      const companyName = sub.company?.legal_name || sub.company_snapshot?.legal_name;
                      const contactPerson = sub.company?.contact_person || sub.company_snapshot?.contact_person;
                      const businessEmail = sub.company?.business_email || sub.company_snapshot?.business_email;
                      return (
                        <tr key={sub.id} className="hover:bg-slate-50/70">
                          <td className="py-3 pr-3">
                            <p className="font-semibold text-slate-900">{companyName}</p>
                            <p className="text-xs text-slate-500">
                              {contactPerson} · {businessEmail}
                            </p>
                          </td>
                          <td className="py-3 pr-3 font-mono tabular-nums">{sub.event_year}</td>
                          <td className="py-3 pr-3">
                            <p className="text-xs font-medium text-slate-800">{sub.package_name}</p>
                            <p className="text-[11px] text-slate-500 capitalize">
                              {sub.commitment_type.replace(/_/g, ' ')}
                            </p>
                          </td>
                          <td className="py-3 pr-3 text-right font-mono font-semibold tabular-nums text-slate-900">
                            {formatCurrency(sub.funding_amount, sub.currency)}
                          </td>
                          <td className="py-3 pr-3">
                            <SubmissionStatusLabel status={sub.status} />
                          </td>
                          <td className="py-3 text-right">
                            <button
                              type="button"
                              onClick={() => openSubmissionReview(sub)}
                              className="px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-50 border border-blue-200 rounded cursor-pointer"
                            >
                              Details
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {selectedSubmission && (
            <aside className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-6 space-y-5">
              <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-4">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    {selectedSubmission.company?.legal_name ||
                      selectedSubmission.company_snapshot?.legal_name}
                  </h2>
                  <p className="text-xs text-slate-500 font-mono">
                    {selectedSubmission.event_year} · {selectedSubmission.package_name}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedSubmission(null)}
                  className="text-xs text-slate-500 hover:text-slate-900 cursor-pointer"
                >
                  Close
                </button>
              </div>

              <div className="space-y-3">
                <div className="bg-slate-50 border border-slate-200 rounded-md p-4">
                  <p className="text-xs text-slate-500">Funding Commitment</p>
                  <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums mt-0.5">
                    {formatCurrency(selectedSubmission.funding_amount, selectedSubmission.currency)}
                  </p>
                  <p className="text-xs text-slate-600 mt-1 capitalize">
                    {selectedSubmission.commitment_type.replace(/_/g, ' ')} · Submitted{' '}
                    {formatDate(selectedSubmission.created_at)}
                  </p>
                </div>

                <dl className="grid grid-cols-2 gap-3 text-xs pt-1">
                  <div>
                    <dt className="text-slate-500">Contact Person</dt>
                    <dd className="font-medium text-slate-900">
                      {selectedSubmission.company?.contact_person ||
                        selectedSubmission.company_snapshot?.contact_person ||
                        '—'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Business Email</dt>
                    <dd className="text-slate-900 break-all">
                      {selectedSubmission.company?.business_email ||
                        selectedSubmission.company_snapshot?.business_email ||
                        '—'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Phone</dt>
                    <dd className="font-mono text-slate-900">
                      {selectedSubmission.company?.phone ||
                        selectedSubmission.company_snapshot?.phone ||
                        '—'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Reg # / Tax ID</dt>
                    <dd className="font-mono text-slate-900">
                      {selectedSubmission.company_snapshot?.registration_number || '—'} /{' '}
                      {selectedSubmission.company_snapshot?.tax_id || '—'}
                    </dd>
                  </div>
                </dl>

                {selectedSubmission.notes && (
                  <div className="text-xs text-slate-700 bg-slate-50 p-3 rounded border border-slate-200">
                    <p className="font-semibold text-slate-800 mb-1">Sponsor Notes</p>
                    <p>{selectedSubmission.notes}</p>
                  </div>
                )}
              </div>

              {selectedSubmission.submission_documents &&
                selectedSubmission.submission_documents.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-xs font-semibold text-slate-700">Attached Files</p>
                    {selectedSubmission.submission_documents.map((doc) => (
                      <button
                        key={doc.id}
                        type="button"
                        onClick={() => handleOpenSignedFile(doc.file_path)}
                        className="w-full flex items-center justify-between text-xs bg-slate-50 px-3 py-2 rounded border border-slate-200 hover:bg-slate-100 cursor-pointer"
                      >
                        <span className="truncate">{doc.file_name}</span>
                        <Download className="w-3.5 h-3.5 text-blue-700 shrink-0" />
                      </button>
                    ))}
                  </div>
                )}

              <form onSubmit={handleSaveSubmissionReview} className="space-y-4 pt-3 border-t border-slate-200">
                <div>
                  <label htmlFor="sub-status" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Submission Status
                  </label>
                  <select
                    id="sub-status"
                    value={submissionStatus}
                    onChange={(e) => setSubmissionStatus(e.target.value as SubmissionStatus)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
                  >
                    <option value="submitted">Submitted</option>
                    <option value="under_review">Under Review</option>
                    <option value="approved">Approved</option>
                    <option value="fulfilled">Fulfilled / Invoiced</option>
                    <option value="declined">Declined</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="sub-admin-notes" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Secretariat Notes (visible to company)
                  </label>
                  <textarea
                    id="sub-admin-notes"
                    rows={3}
                    value={submissionAdminNotes}
                    onChange={(e) => setSubmissionAdminNotes(e.target.value)}
                    placeholder="Add invoice reference, booth assignment, or review note."
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                  />
                </div>

                <button
                  type="submit"
                  disabled={savingSubmission}
                  className="w-full py-2.5 text-sm font-semibold text-white bg-slate-900 hover:bg-blue-800 rounded-md cursor-pointer disabled:opacity-50"
                >
                  {savingSubmission ? 'Updating...' : 'Update Submission Status'}
                </button>
              </form>
            </aside>
          )}
        </div>
      )}

      {/* TAB 2: Company Verifications */}
      {tab === 'companies' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className={`${selectedCompany ? 'lg:col-span-7' : 'lg:col-span-12'} bg-white border border-slate-200 rounded-lg p-6 space-y-4`}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-sm">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" aria-hidden="true" />
                <input
                  type="search"
                  value={companySearch}
                  onChange={(e) => setCompanySearch(e.target.value)}
                  placeholder="Search company, email, or reg #"
                  className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>
              <select
                aria-label="Filter companies by status"
                value={companyFilter}
                onChange={(e) => setCompanyFilter(e.target.value)}
                className="px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
              >
                <option value="all">All Statuses</option>
                <option value="pending">Pending Review</option>
                <option value="change_requests">Change Requests</option>
                <option value="needs_changes">Needs Changes</option>
                <option value="verified">Verified</option>
                <option value="rejected">Declined</option>
              </select>
            </div>

            {loading ? (
              <div className="h-40 bg-slate-100 rounded animate-pulse" />
            ) : filteredCompanies.length === 0 ? (
              <p className="text-sm text-slate-500 py-8 text-center">No matching companies found.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                      <th className="py-2.5 pr-3">Company</th>
                      <th className="py-2.5 pr-3">Industry</th>
                      <th className="py-2.5 pr-3">Status</th>
                      <th className="py-2.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredCompanies.map((comp) => (
                      <tr key={comp.id} className="hover:bg-slate-50/70">
                        <td className="py-3 pr-3">
                          <p className="font-semibold text-slate-900">{comp.legal_name}</p>
                          <p className="text-xs text-slate-500">
                            {comp.contact_person} · {comp.business_email}
                          </p>
                          {comp.pending_change_request && (
                            <p className="text-xs font-medium text-blue-700 mt-0.5">
                              Change request pending
                            </p>
                          )}
                        </td>
                        <td className="py-3 pr-3 text-xs text-slate-700">{comp.industry}</td>
                        <td className="py-3 pr-3">
                          <VerificationStatusLabel status={comp.verification_status} />
                        </td>
                        <td className="py-3 text-right">
                          <button
                            type="button"
                            onClick={() => openCompanyReview(comp)}
                            className="px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-50 border border-blue-200 rounded cursor-pointer"
                          >
                            Review
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {selectedCompany && (
            <aside className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-6 space-y-5">
              <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-4">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">{selectedCompany.legal_name}</h2>
                  <p className="text-xs text-slate-500">
                    Registered {formatDate(selectedCompany.created_at)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedCompany(null)}
                  className="text-xs text-slate-500 hover:text-slate-900 cursor-pointer"
                >
                  Close
                </button>
              </div>

              <dl className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <dt className="text-slate-500">Contact</dt>
                  <dd className="font-medium text-slate-900">{selectedCompany.contact_person}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Email</dt>
                  <dd className="text-slate-900 break-all">{selectedCompany.business_email}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Phone</dt>
                  <dd className="font-mono text-slate-900">{selectedCompany.phone}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Reg # / Tax ID</dt>
                  <dd className="font-mono text-slate-900">
                    {selectedCompany.registration_number || '—'} / {selectedCompany.tax_id || '—'}
                  </dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-slate-500">Location</dt>
                  <dd className="text-slate-900">
                    {[selectedCompany.address, selectedCompany.city, selectedCompany.country]
                      .filter(Boolean)
                      .join(', ')}
                  </dd>
                </div>
              </dl>

              {selectedCompany.pending_change_request && (
                <div className="p-3.5 bg-blue-50 border border-blue-200 rounded-md text-xs space-y-2">
                  <p className="font-semibold text-blue-950">Pending Change Request</p>
                  {selectedCompany.change_request_reason && (
                    <p className="text-blue-900">Reason: {selectedCompany.change_request_reason}</p>
                  )}
                  <pre className="text-[11px] font-mono bg-white p-2 rounded border border-blue-100 overflow-x-auto">
                    {JSON.stringify(selectedCompany.pending_change_request, null, 2)}
                  </pre>
                  <label className="flex items-center gap-2 text-blue-950 font-medium">
                    <input
                      type="checkbox"
                      checked={applyPendingChanges}
                      onChange={(e) => setApplyPendingChanges(e.target.checked)}
                    />
                    <span>Apply requested changes upon approval</span>
                  </label>
                </div>
              )}

              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-700">Supporting Documents</p>
                {selectedCompanyDocs.length === 0 ? (
                  <p className="text-xs text-slate-500">No documents attached.</p>
                ) : (
                  <ul className="space-y-1.5 text-xs">
                    {selectedCompanyDocs.map((doc) => (
                      <li key={doc.id} className="flex items-center justify-between bg-slate-50 px-3 py-2 rounded border border-slate-200">
                        <span className="truncate">{doc.file_name}</span>
                        <button
                          type="button"
                          onClick={() => handleOpenSignedFile(doc.file_path)}
                          className="inline-flex items-center gap-1 text-blue-700 hover:underline shrink-0 cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Open</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <form onSubmit={handleSaveCompanyReview} className="space-y-4 pt-3 border-t border-slate-200">
                <div>
                  <label htmlFor="admin-company-decision" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Verification Decision
                  </label>
                  <select
                    id="admin-company-decision"
                    value={companyDecision}
                    onChange={(e) => setCompanyDecision(e.target.value as VerificationStatus)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
                  >
                    <option value="verified">Approve &amp; Verify Company</option>
                    <option value="needs_changes">Request Changes</option>
                    <option value="pending">Keep Pending Review</option>
                    <option value="rejected">Decline Verification</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="admin-company-notes" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Review Notes / Requested Changes
                  </label>
                  <textarea
                    id="admin-company-notes"
                    rows={3}
                    value={companyReviewNotes}
                    onChange={(e) => setCompanyReviewNotes(e.target.value)}
                    placeholder="Provide clear feedback visible to the company."
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                  />
                </div>

                <button
                  type="submit"
                  disabled={savingReview}
                  className="w-full py-2.5 text-sm font-semibold text-white bg-slate-900 hover:bg-blue-800 rounded-md cursor-pointer disabled:opacity-50"
                >
                  {savingReview ? 'Saving Decision...' : 'Save Verification Decision'}
                </button>
              </form>
            </aside>
          )}
        </div>
      )}

      {/* TAB 3: Editable Sponsorship Packages & Event Cycles */}
      {tab === 'packages' && (
        <div className="space-y-8">
          <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-5">
            <div className="flex items-center justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Sponsorship Packages</h2>
                <p className="text-xs text-slate-500">
                  Changes made here update the public Sponsorship Information page and submission form.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setEditingPkg({
                    slug: `tier-${packages.length + 1}`,
                    name: '',
                    tier_order: packages.length + 1,
                    suggested_amount: '0',
                    currency: 'INR',
                    summary: '',
                    booth_specs: '',
                    benefitsText: '',
                    is_active: true,
                  })
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-blue-800 rounded-md cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Package</span>
              </button>
            </div>

            {editingPkg && (
              <form onSubmit={handleSavePackage} className="p-5 bg-slate-50 border border-slate-200 rounded-lg space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Name *</label>
                    <input
                      type="text"
                      required
                      value={editingPkg.name}
                      onChange={(e) => setEditingPkg({ ...editingPkg, name: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Slug *</label>
                    <input
                      type="text"
                      required
                      value={editingPkg.slug}
                      onChange={(e) => setEditingPkg({ ...editingPkg, slug: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Suggested Amount (0 = Custom)
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="number"
                        min="0"
                        required
                        value={editingPkg.suggested_amount}
                        onChange={(e) => setEditingPkg({ ...editingPkg, suggested_amount: e.target.value })}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white font-mono"
                      />
                      <select
                        aria-label="Package currency"
                        value={editingPkg.currency}
                        onChange={(e) => setEditingPkg({ ...editingPkg, currency: e.target.value })}
                        className="px-2.5 py-2 text-sm border border-slate-300 rounded-md bg-white font-mono"
                      >
                        <option value="INR">INR</option>
                        <option value="USD">USD</option>
                        <option value="EUR">EUR</option>
                        <option value="GBP">GBP</option>
                      </select>
                    </div>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Summary *</label>
                  <input
                    type="text"
                    required
                    value={editingPkg.summary}
                    onChange={(e) => setEditingPkg({ ...editingPkg, summary: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Booth Specs</label>
                    <input
                      type="text"
                      value={editingPkg.booth_specs}
                      onChange={(e) => setEditingPkg({ ...editingPkg, booth_specs: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
                    />
                  </div>
                  <div className="flex items-end pb-2">
                    <label className="flex items-center gap-2 text-sm font-medium text-slate-800">
                      <input
                        type="checkbox"
                        checked={editingPkg.is_active}
                        onChange={(e) => setEditingPkg({ ...editingPkg, is_active: e.target.checked })}
                      />
                      <span>Visible on public sponsorships page</span>
                    </label>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Benefits (one per line)
                  </label>
                  <textarea
                    rows={4}
                    value={editingPkg.benefitsText}
                    onChange={(e) => setEditingPkg({ ...editingPkg, benefitsText: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
                  />
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-blue-800 rounded-md cursor-pointer"
                  >
                    Save Package
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingPkg(null)}
                    className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-300 rounded-md cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            <div className="divide-y divide-slate-100">
              {packages.map((pkg) => (
                <div key={pkg.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <p className="font-semibold text-slate-900">
                      {pkg.name}{' '}
                      <span className="text-xs font-normal text-slate-500">
                        · {pkg.is_active ? 'Active' : 'Hidden'}
                      </span>
                    </p>
                    <p className="text-xs text-slate-600 mt-0.5">{pkg.summary}</p>
                  </div>
                  <div className="flex items-center gap-4 shrink-0">
                    <span className="font-mono text-sm font-semibold tabular-nums">
                      {pkg.suggested_amount > 0
                        ? formatCurrency(pkg.suggested_amount, pkg.currency)
                        : 'Custom'}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setEditingPkg({
                          id: pkg.id,
                          slug: pkg.slug,
                          name: pkg.name,
                          tier_order: pkg.tier_order,
                          suggested_amount: String(pkg.suggested_amount),
                          currency: pkg.currency,
                          summary: pkg.summary,
                          booth_specs: pkg.booth_specs ?? '',
                          benefitsText: pkg.benefits.join('\n'),
                          is_active: pkg.is_active,
                        })
                      }
                      className="px-3 py-1.5 text-xs font-semibold text-blue-700 border border-blue-200 rounded hover:bg-blue-50 cursor-pointer"
                    >
                      Edit
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-5">
            <h2 className="text-lg font-bold text-slate-900 border-b border-slate-200 pb-3">
              Event Cycles
            </h2>
            <div className="divide-y divide-slate-100">
              {cycles.map((c) => (
                <div key={c.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm">
                  <div>
                    <p className="font-semibold text-slate-900">
                      <span className="font-mono">{c.year}</span> · {c.title}
                    </p>
                    <p className="text-xs text-slate-600">
                      {c.event_dates} · {c.location}
                    </p>
                  </div>
                  <span className="text-xs font-medium text-slate-600">
                    {c.is_active ? 'Open for submissions' : 'Closed'}
                  </span>
                </div>
              ))}
            </div>

            <form onSubmit={handleAddCycle} className="pt-4 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <input
                type="number"
                required
                placeholder="Year (e.g. 2028)"
                value={newCycle.year}
                onChange={(e) => setNewCycle({ ...newCycle, year: e.target.value })}
                className="px-3 py-2 text-sm border border-slate-300 rounded-md font-mono"
              />
              <input
                type="text"
                required
                placeholder="Cycle title"
                value={newCycle.title}
                onChange={(e) => setNewCycle({ ...newCycle, title: e.target.value })}
                className="px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
              <input
                type="text"
                required
                placeholder="City & venue"
                value={newCycle.location}
                onChange={(e) => setNewCycle({ ...newCycle, location: e.target.value })}
                className="px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
              <input
                type="text"
                required
                placeholder="Event date & hours"
                value={newCycle.event_dates}
                onChange={(e) => setNewCycle({ ...newCycle, event_dates: e.target.value })}
                className="px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
              <button
                type="submit"
                className="sm:col-span-2 lg:col-span-4 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-blue-800 rounded-md w-fit cursor-pointer"
              >
                Add New Event Cycle
              </button>
            </form>
          </section>
        </div>
      )}

      {/* TAB 4: Contact Inquiries */}
      {tab === 'inquiries' && (
        <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
          <h2 className="text-lg font-bold text-slate-900">Contact Inquiries</h2>
          {messages.length === 0 ? (
            <p className="text-sm text-slate-500 py-6">No contact messages received yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {messages.map((msg) => (
                <div key={msg.id} className="py-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="space-y-1 text-sm">
                    <p className="font-semibold text-slate-900">
                      {msg.name} {msg.organization ? `· ${msg.organization}` : ''}
                    </p>
                    <p className="text-xs text-slate-500">
                      {msg.email} · {msg.inquiry_type} · {formatDate(msg.created_at)}
                    </p>
                    <p className="text-slate-700 pt-1">{msg.message}</p>
                  </div>
                  <select
                    aria-label={`Status for ${msg.name}`}
                    value={msg.status}
                    onChange={async (e) => {
                      const next = e.target.value as 'new' | 'replied' | 'archived';
                      await adminUpdateContactStatus(msg.id, next);
                      setMessages((prev) =>
                        prev.map((m) => (m.id === msg.id ? { ...m, status: next } : m))
                      );
                    }}
                    className="px-3 py-1.5 text-xs border border-slate-300 rounded-md bg-white shrink-0"
                  >
                    <option value="new">New</option>
                    <option value="replied">Replied</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
