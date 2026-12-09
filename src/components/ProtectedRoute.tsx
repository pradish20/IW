import React from 'react';
import { Link } from 'react-router-dom';
import { LockKeyhole } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-16">
        <div className="bg-white border border-slate-200 rounded-lg p-8 space-y-4 animate-pulse">
          <div className="h-6 bg-slate-200 rounded w-1/3" />
          <div className="h-4 bg-slate-100 rounded w-2/3" />
          <div className="h-32 bg-slate-100 rounded w-full" />
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20">
        <div className="bg-white border border-slate-200 rounded-lg p-8 space-y-4">
          <div className="flex items-center gap-2.5 text-slate-900">
            <LockKeyhole className="w-5 h-5 text-blue-700" aria-hidden="true" />
            <h1 className="text-xl font-bold">Sign in required</h1>
          </div>
          <p className="text-sm text-slate-600 leading-relaxed">
            Sign in with your company account to view verification status, manage profile details, or submit sponsorship funding.
          </p>
          <div className="pt-2 flex flex-wrap gap-3">
            <Link
              to="/auth"
              className="inline-flex items-center justify-center px-5 py-2.5 text-sm font-medium text-white bg-slate-900 hover:bg-blue-800 rounded-md transition-colors"
            >
              Go to Sign In
            </Link>
            <Link
              to="/"
              className="inline-flex items-center justify-center px-4 py-2.5 text-sm font-medium text-slate-700 border border-slate-300 hover:bg-slate-50 rounded-md transition-colors"
            >
              Return Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
