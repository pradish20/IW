import { Check, Copy, Database, KeyRound, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';

export function SetupGuidePage() {
  const { isConfigured } = useAuth();
  const [copiedSql, setCopiedSql] = useState(false);

  const adminSql = `update public.profiles\nset role = 'admin'\nwhere email = 'admin@your-organization.com';`;

  const copyAdminSql = async () => {
    await navigator.clipboard.writeText(adminSql);
    setCopiedSql(true);
    setTimeout(() => setCopiedSql(false), 2000);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="space-y-2">
        <p className="text-xs font-mono font-medium text-blue-700">
          Environment &amp; Database Configuration
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">
          Supabase Setup &amp; Migration Guide
        </h1>
        <p className="text-sm sm:text-base text-slate-600">
          Current browser connection status:{' '}
          <span className={`font-semibold ${isConfigured ? 'text-emerald-700' : 'text-amber-700'}`}>
            {isConfigured ? 'Connected to Supabase' : 'Pending Environment Variables'}
          </span>
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg p-6 sm:p-8 space-y-4">
        <div className="flex items-center gap-2.5">
          <KeyRound className="w-5 h-5 text-blue-700" aria-hidden="true" />
          <h2 className="text-lg font-bold text-slate-900">1. Environment Variables</h2>
        </div>
        <p className="text-sm text-slate-600 leading-relaxed">
          Configure these two public client variables in your <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">.env</code> file or hosting secrets panel. Never expose <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">SUPABASE_SERVICE_ROLE_KEY</code> in browser variables.
        </p>
        <pre className="bg-slate-900 text-slate-100 p-4 rounded-md text-xs font-mono overflow-x-auto">
{`VITE_SUPABASE_URL="https://YOUR-PROJECT-REF.supabase.co"
VITE_SUPABASE_ANON_KEY="YOUR-SUPABASE-ANON-KEY"`}
        </pre>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg p-6 sm:p-8 space-y-4">
        <div className="flex items-center gap-2.5">
          <Database className="w-5 h-5 text-blue-700" aria-hidden="true" />
          <h2 className="text-lg font-bold text-slate-900">2. Run Initial Migration &amp; RLS Policies</h2>
        </div>
        <p className="text-sm text-slate-600 leading-relaxed">
          Open the <strong>SQL Editor</strong> in your Supabase project dashboard and execute the full contents of{' '}
          <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">
            supabase/migrations/001_initial_schema.sql
          </code>
          . This provisions:
        </p>
        <ul className="list-disc pl-5 text-sm text-slate-700 space-y-1.5">
          <li>
            Protected <code className="font-mono text-xs">profiles</code> table with automatic <code className="font-mono text-xs">company</code> role assignment and anti-escalation triggers
          </li>
          <li>
            <code className="font-mono text-xs">companies</code> and <code className="font-mono text-xs">company_documents</code> tables enforcing one profile per company and automatic re-verification when core identity fields change
          </li>
          <li>
            <code className="font-mono text-xs">event_cycles</code>, editable <code className="font-mono text-xs">sponsorship_packages</code>, <code className="font-mono text-xs">sponsorship_submissions</code>, and <code className="font-mono text-xs">submission_documents</code>
          </li>
          <li>
            Private <code className="font-mono text-xs">iw-documents</code> Storage bucket with owner/admin RLS policies
          </li>
        </ul>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg p-6 sm:p-8 space-y-4">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="w-5 h-5 text-blue-700" aria-hidden="true" />
          <h2 className="text-lg font-bold text-slate-900">3. Promote First Administrator</h2>
        </div>
        <p className="text-sm text-slate-600 leading-relaxed">
          Sign up normally through the website, verify the email address, and run this SQL statement in the Supabase SQL Editor to grant administrator access:
        </p>
        <div className="relative">
          <pre className="bg-slate-900 text-slate-100 p-4 rounded-md text-xs font-mono overflow-x-auto">
            {adminSql}
          </pre>
          <button
            type="button"
            onClick={copyAdminSql}
            className="absolute top-3 right-3 inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-100 rounded border border-slate-700 cursor-pointer"
          >
            {copiedSql ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedSql ? 'Copied' : 'Copy'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
