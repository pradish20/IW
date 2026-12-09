import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  previewGetCurrentSession,
  previewSignOut,
  type SandboxAccount,
} from '../services/previewStore';
import type { Company, Profile } from '../types/database';

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  company: Company | null;
  loading: boolean;
  isConfigured: boolean;
  isSandboxMode: boolean;
  isEmailVerified: boolean;
  isAdmin: boolean;
  refreshAccount: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function sandboxAccountToUser(account: SandboxAccount): User {
  return {
    id: account.id,
    email: account.email,
    email_confirmed_at: account.email_confirmed_at ?? undefined,
    app_metadata: { provider: 'sandbox' },
    user_metadata: { full_name: account.full_name },
    aud: 'authenticated',
    created_at: account.email_confirmed_at ?? new Date().toISOString(),
  } as User;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [sandboxUser, setSandboxUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [company, setCompany] = useState<Company | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const loadSupabaseAccount = useCallback(async (userId: string) => {
    if (!supabase) return;

    const [{ data: profileData }, { data: companyData }] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
      supabase.from('companies').select('*').eq('owner_user_id', userId).maybeSingle(),
    ]);

    setProfile((profileData as Profile | null) ?? null);
    setCompany((companyData as Company | null) ?? null);
  }, []);

  const loadSandboxAccount = useCallback(() => {
    const { account, profile: sbProfile, company: sbCompany } = previewGetCurrentSession();
    setSandboxUser(account ? sandboxAccountToUser(account) : null);
    setProfile(sbProfile);
    setCompany(sbCompany);
  }, []);

  const refreshAccount = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      loadSandboxAccount();
      return;
    }

    const {
      data: { session: currentSession },
    } = await supabase.auth.getSession();
    setSession(currentSession);
    if (currentSession?.user) {
      await loadSupabaseAccount(currentSession.user.id);
    } else {
      setProfile(null);
      setCompany(null);
    }
  }, [loadSupabaseAccount, loadSandboxAccount]);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      loadSandboxAccount();
      setLoading(false);
      return;
    }

    let mounted = true;

    supabase.auth.getSession().then(async ({ data }) => {
      if (!mounted) return;
      setSession(data.session);
      if (data.session?.user) {
        await loadSupabaseAccount(data.session.user.id);
      }
      if (mounted) {
        setLoading(false);
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession);
      if (nextSession?.user) {
        loadSupabaseAccount(nextSession.user.id).finally(() => {
          if (mounted) setLoading(false);
        });
      } else {
        setProfile(null);
        setCompany(null);
        setLoading(false);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [loadSupabaseAccount, loadSandboxAccount]);

  const signOut = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      previewSignOut();
      setSandboxUser(null);
      setProfile(null);
      setCompany(null);
      return;
    }
    await supabase.auth.signOut();
    setSession(null);
    setProfile(null);
    setCompany(null);
  }, []);

  const user = isSupabaseConfigured ? (session?.user ?? null) : sandboxUser;
  const isEmailVerified = Boolean(user?.email_confirmed_at);
  const isAdmin = profile?.role === 'admin';

  return (
    <AuthContext.Provider
      value={{
        session,
        user,
        profile,
        company,
        loading,
        isConfigured: isSupabaseConfigured,
        isSandboxMode: !isSupabaseConfigured,
        isEmailVerified,
        isAdmin,
        refreshAccount,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
