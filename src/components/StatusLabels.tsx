import { AlertCircle, CheckCircle2, Clock, FileCheck2, XCircle } from 'lucide-react';
import type { SubmissionStatus, VerificationStatus } from '../types/database';

export function VerificationStatusLabel({ status }: { status: VerificationStatus }) {
  const config: Record<
    VerificationStatus,
    { label: string; colorClass: string; Icon: typeof CheckCircle2 }
  > = {
    verified: {
      label: 'Verified Company',
      colorClass: 'text-emerald-700',
      Icon: CheckCircle2,
    },
    pending: {
      label: 'Pending Review',
      colorClass: 'text-amber-700',
      Icon: Clock,
    },
    needs_changes: {
      label: 'Changes Requested',
      colorClass: 'text-amber-800',
      Icon: AlertCircle,
    },
    rejected: {
      label: 'Verification Declined',
      colorClass: 'text-red-700',
      Icon: XCircle,
    },
  };

  const { label, colorClass, Icon } = config[status];
  return (
    <span className={`inline-flex items-center gap-1.5 text-sm font-semibold whitespace-nowrap ${colorClass}`}>
      <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

export function SubmissionStatusLabel({ status }: { status: SubmissionStatus }) {
  const config: Record<
    SubmissionStatus,
    { label: string; colorClass: string; Icon: typeof CheckCircle2 }
  > = {
    submitted: {
      label: 'Submitted',
      colorClass: 'text-slate-700',
      Icon: Clock,
    },
    under_review: {
      label: 'Under Review',
      colorClass: 'text-amber-700',
      Icon: AlertCircle,
    },
    approved: {
      label: 'Approved',
      colorClass: 'text-emerald-700',
      Icon: CheckCircle2,
    },
    fulfilled: {
      label: 'Fulfilled',
      colorClass: 'text-blue-700',
      Icon: FileCheck2,
    },
    declined: {
      label: 'Declined',
      colorClass: 'text-red-700',
      Icon: XCircle,
    },
  };

  const { label, colorClass, Icon } = config[status];
  return (
    <span className={`inline-flex items-center gap-1.5 text-sm font-medium whitespace-nowrap ${colorClass}`}>
      <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

export function formatCurrency(amount: number, currency = 'INR'): string {
  const locale = currency === 'INR' ? 'en-IN' : 'en-US';
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(date);
}
