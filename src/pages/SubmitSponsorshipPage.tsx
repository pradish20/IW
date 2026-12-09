import React, { useEffect, useState } from 'react';
import { ArrowLeft, Building2, CheckCircle2, Lock, Upload, X } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { VerificationStatusLabel, formatCurrency } from '../components/StatusLabels';
import { useAuth } from '../context/AuthContext';
import { DEFAULT_EVENT_CYCLES, DEFAULT_SPONSORSHIP_PACKAGES } from '../data/defaultCatalog';
import {
  createSponsorshipSubmission,
  fetchEventCycles,
  fetchPublicPackages,
  validateUploadFile,
} from '../services/iwService';
import type { CommitmentType, EventCycle, SponsorshipPackage } from '../types/database';

export function SubmitSponsorshipPage() {
  const { user, company, isEmailVerified } = useAuth();
  const [searchParams] = useSearchParams();
  const initialSlug = searchParams.get('package') ?? '';

  const [cycles, setCycles] = useState<EventCycle[]>(DEFAULT_EVENT_CYCLES);
  const [packages, setPackages] = useState<SponsorshipPackage[]>(DEFAULT_SPONSORSHIP_PACKAGES);

  const [selectedCycleId, setSelectedCycleId] = useState('');
  const [selectedPackageId, setSelectedPackageId] = useState('');
  const [customPackageName, setCustomPackageName] = useState('');
  const [fundingAmount, setFundingAmount] = useState('');
  const [currency, setCurrency] = useState('INR');
  const [commitmentType, setCommitmentType] = useState<CommitmentType>('confirmed_pledge');
  const [notes, setNotes] = useState('');
  const [files, setFiles] = useState<File[]>([]);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([fetchEventCycles(true), fetchPublicPackages()]).then(([cycleRes, pkgRes]) => {
      setCycles(cycleRes.cycles);
      setPackages(pkgRes.packages);

      if (cycleRes.cycles.length > 0) {
        setSelectedCycleId(cycleRes.cycles[0].id);
      }

      const matched = pkgRes.packages.find((p) => p.slug === initialSlug) ?? pkgRes.packages[0];
      if (matched) {
        setSelectedPackageId(matched.id);
        setFundingAmount(matched.suggested_amount > 0 ? String(matched.suggested_amount) : '');
        setCurrency(matched.currency);
      }
    });
  }, [initialSlug]);

  const handlePackageChange = (pkgId: string) => {
    setSelectedPackageId(pkgId);
    const pkg = packages.find((p) => p.id === pkgId);
    if (pkg) {
      if (pkg.suggested_amount > 0) {
        setFundingAmount(String(pkg.suggested_amount));
      }
      setCurrency(pkg.currency);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files ?? []);
    for (const file of picked) {
      const validationError = validateUploadFile(file);
      if (validationError) {
        setError(validationError);
        return;
      }
    }
    setError(null);
    setFiles((prev) => [...prev, ...picked]);
    e.target.value = '';
  };

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !company) return;
    setError(null);

    const amountNum = Number(fundingAmount);
    if (!Number.isFinite(amountNum) || amountNum <= 0) {
      setError('Please enter a valid funding commitment amount greater than 0.');
      return;
    }

    const cycle = cycles.find((c) => c.id === selectedCycleId);
    if (!cycle) {
      setError('Please select an active event cycle.');
      return;
    }

    const pkg = packages.find((p) => p.id === selectedPackageId);
    const packageName = selectedPackageId === 'custom' ? customPackageName.trim() : pkg?.name ?? '';
    if (!packageName) {
      setError('Please select a sponsorship package or enter a custom tier name.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await createSponsorshipSubmission({
        company,
        userId: user.id,
        eventCycleId: cycle.id.startsWith('default-') ? null : cycle.id,
        eventYear: cycle.year,
        packageId: !pkg || pkg.id.startsWith('default-') ? null : pkg.id,
        packageName,
        fundingAmount: amountNum,
        currency,
        commitmentType,
        notes,
        files,
      });
      setSubmittedId(created.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit sponsorship.');
    } finally {
      setSubmitting(false);
    }
  };

  // Gate if company is missing or not verified
  if (!company || company.verification_status !== 'verified' || !isEmailVerified) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
        <div className="bg-white border border-slate-200 rounded-lg p-8 space-y-4">
          <div className="flex items-center gap-2.5 text-slate-900">
            <Lock className="w-5 h-5 text-amber-700" aria-hidden="true" />
            <h1 className="text-xl font-bold">Company verification required first</h1>
          </div>
          <p className="text-sm text-slate-600 leading-relaxed">
            Sponsorship submissions automatically draw from a verified company profile so your legal
            and contact credentials only have to be reviewed once.
          </p>
          {company && (
            <div className="py-3 border-y border-slate-100 flex items-center justify-between text-sm">
              <span className="text-slate-600">Current status for {company.legal_name}:</span>
              <VerificationStatusLabel status={company.verification_status} />
            </div>
          )}
          <div className="pt-2">
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-slate-900 hover:bg-blue-800 rounded-md"
            >
              <span>{company ? 'Return to Company Portal' : 'Complete Company Profile'}</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (submittedId) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="bg-white border border-slate-200 rounded-lg p-8 space-y-5">
          <div className="flex items-center gap-3 text-emerald-700">
            <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
            <h1 className="text-2xl font-bold text-slate-900">Sponsorship submission recorded</h1>
          </div>
          <p className="text-sm text-slate-600 leading-relaxed">
            Your sponsorship funding commitment for{' '}
            <span className="font-semibold text-slate-900">{company.legal_name}</span> has been
            saved using your verified profile and queued for secretariat review. No payment has been
            charged online.
          </p>
          <p className="text-xs font-mono text-slate-500">Submission Reference: {submittedId}</p>
          <div className="pt-2 flex flex-wrap gap-3">
            <Link
              to="/dashboard"
              className="px-5 py-2.5 text-sm font-semibold text-white bg-slate-900 hover:bg-blue-800 rounded-md"
            >
              View Submission History
            </Link>
            <button
              type="button"
              onClick={() => {
                setSubmittedId(null);
                setNotes('');
                setFiles([]);
              }}
              className="px-4 py-2.5 text-sm font-medium text-slate-700 border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer"
            >
              Submit Another Cycle
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex items-center justify-between gap-4">
        <div>
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Back to Company Portal</span>
          </Link>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Submit Event Cycle Sponsorship
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Your verified company profile is attached automatically—enter only the new funding
            details for this event cycle.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Saved Verified Company Profile (Read-Only Reuse) */}
        <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-lg p-6 space-y-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Building2 className="w-4 h-4 text-blue-700" aria-hidden="true" />
              <h2 className="text-sm font-bold text-slate-900">Verified Company Profile</h2>
            </div>
            <VerificationStatusLabel status={company.verification_status} />
          </div>

          <dl className="space-y-3 text-xs">
            <div>
              <dt className="text-slate-500">Legal Entity</dt>
              <dd className="font-semibold text-slate-900 text-sm mt-0.5">{company.legal_name}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Contact Person</dt>
              <dd className="text-slate-800 mt-0.5">{company.contact_person}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Business Email</dt>
              <dd className="text-slate-800 mt-0.5">{company.business_email}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Industry</dt>
              <dd className="text-slate-800 mt-0.5">{company.industry}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Registration / Country</dt>
              <dd className="text-slate-800 mt-0.5 font-mono">
                {company.registration_number || 'On file'} · {company.country}
              </dd>
            </div>
          </dl>

          <p className="text-xs text-slate-500 pt-3 border-t border-slate-100">
            Need to update corporate records?{' '}
            <Link to="/dashboard" className="text-blue-700 hover:underline font-medium">
              Request profile changes
            </Link>
          </p>
        </aside>

        {/* New Sponsorship Funding Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-8 bg-white border border-slate-200 rounded-lg p-6 sm:p-8 space-y-6"
          noValidate
        >
          {error && (
            <div role="alert" className="border border-red-200 bg-red-50 text-red-900 text-sm rounded-md p-3.5">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label htmlFor="event-cycle" className="block text-sm font-medium text-slate-800 mb-1.5">
                Event Cycle / Year *
              </label>
              <select
                id="event-cycle"
                value={selectedCycleId}
                onChange={(e) => setSelectedCycleId(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-md bg-white"
              >
                {cycles.map((cycle) => (
                  <option key={cycle.id} value={cycle.id}>
                    {cycle.year} — {cycle.location}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="commitment-type" className="block text-sm font-medium text-slate-800 mb-1.5">
                Funding Commitment Type *
              </label>
              <select
                id="commitment-type"
                value={commitmentType}
                onChange={(e) => setCommitmentType(e.target.value as CommitmentType)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-md bg-white"
              >
                <option value="confirmed_pledge">Confirmed Sponsorship Pledge</option>
                <option value="conditional_grant">Conditional Budget / Grant</option>
                <option value="in_kind_plus_cash">Cash + Equipment / In-Kind Support</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="package-select" className="block text-sm font-medium text-slate-800 mb-1.5">
              Sponsorship Package / Tier *
            </label>
            <select
              id="package-select"
              value={selectedPackageId}
              onChange={(e) => handlePackageChange(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-md bg-white"
            >
              {packages.map((pkg) => (
                <option key={pkg.id} value={pkg.id}>
                  {pkg.name}
                  {pkg.suggested_amount > 0
                    ? ` (${formatCurrency(pkg.suggested_amount, pkg.currency)})`
                    : ''}
                </option>
              ))}
              <option value="custom">Custom Sponsorship Tier</option>
            </select>
          </div>

          {selectedPackageId === 'custom' && (
            <div>
              <label htmlFor="custom-pkg" className="block text-sm font-medium text-slate-800 mb-1.5">
                Custom Sponsorship Title *
              </label>
              <input
                id="custom-pkg"
                type="text"
                required
                value={customPackageName}
                onChange={(e) => setCustomPackageName(e.target.value)}
                placeholder="Specify custom sponsorship tier name"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-md"
              />
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="funding-amount" className="block text-sm font-medium text-slate-800 mb-1.5">
                Funding Commitment Amount *
              </label>
              <input
                id="funding-amount"
                type="number"
                min="1"
                step="any"
                required
                placeholder="Enter committed funding amount"
                value={fundingAmount}
                onChange={(e) => setFundingAmount(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-md font-mono tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="currency" className="block text-sm font-medium text-slate-800 mb-1.5">
                Currency
              </label>
              <select
                id="currency"
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-md bg-white font-mono"
              >
                <option value="INR">INR</option>
                <option value="USD">USD</option>
                <option value="EUR">EUR</option>
                <option value="GBP">GBP</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="submission-notes" className="block text-sm font-medium text-slate-800 mb-1.5">
              Cycle Notes &amp; Pavilion Preferences
            </label>
            <textarea
              id="submission-notes"
              rows={4}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Include hiring track focus, interview suite needs, PO reference numbers, or co-branding requests."
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-md"
            />
          </div>

          <div className="space-y-3">
            <label className="block text-sm font-medium text-slate-800">
              Optional Supporting Files (Purchase Order, Sponsorship Brief)
            </label>
            <label className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-800 border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer">
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Attach Supporting File</span>
              <input
                type="file"
                multiple
                accept=".pdf,.png,.jpg,.jpeg,.docx"
                onChange={handleFileSelect}
                className="sr-only"
              />
            </label>
            {files.length > 0 && (
              <ul className="space-y-1.5 text-xs">
                {files.map((file, idx) => (
                  <li
                    key={`${file.name}-${idx}`}
                    className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded px-3 py-1.5"
                  >
                    <span className="truncate">{file.name}</span>
                    <button
                      type="button"
                      onClick={() => removeFile(idx)}
                      aria-label={`Remove ${file.name}`}
                      className="text-slate-500 hover:text-red-700 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-xs text-slate-500">
              No online payment is collected. Secretariat issues invoices after review.
            </p>
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 text-sm font-semibold text-white bg-slate-900 hover:bg-blue-800 rounded-md transition-colors disabled:opacity-50 whitespace-nowrap cursor-pointer"
            >
              {submitting ? 'Submitting...' : 'Submit Sponsorship Funding'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
