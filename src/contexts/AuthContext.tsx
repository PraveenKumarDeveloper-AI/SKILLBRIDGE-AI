import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import type { StudentProfile } from '../types/database';

interface RegisterPayload {
  name: string;
  register_number: string;
  email: string;
  department: string;
  college: string;
  year_of_study: string;
  password: string;
}

interface AuthContextValue {
  user: User | null;
  session: Session | null;
  student: StudentProfile | null;
  loading: boolean;
  isConfigured: boolean;
  refreshProfile: () => Promise<void>;
  signUpStudent: (payload: RegisterPayload) => Promise<{ needsEmailVerification: boolean }>;
  signInStudent: (email: string, password: string) => Promise<void>;
  signOutStudent: () => Promise<void>;
  resendVerificationEmail: (email: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [student, setStudent] = useState<StudentProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const ensureAndFetchStudentProfile = useCallback(async (authUser: User | null) => {
    if (!authUser || !isSupabaseConfigured) {
      setStudent(null);
      return;
    }

    const { data, error } = await supabase
      .from('students')
      .select('*')
      .eq('id', authUser.id)
      .maybeSingle();

    if (error) {
      console.error('Failed to fetch student profile:', error.message);
      setStudent(null);
      return;
    }

    if (data) {
      setStudent(data as StudentProfile);
      return;
    }

    // Fallback upsert if DB trigger didn't run prior to user verification
    const meta = authUser.user_metadata ?? {};
    const fallbackProfile = {
      id: authUser.id,
      name: (meta.name as string) || authUser.email?.split('@')[0] || 'Student',
      register_number: (meta.register_number as string) || `REG-${authUser.id.slice(0, 8)}`,
      email: authUser.email || '',
      department: (meta.department as string) || 'Computer Science',
      college: (meta.college as string) || 'Engineering College',
      year_of_study: (meta.year_of_study as string) || '1st Year',
    };

    const { data: inserted, error: insertError } = await supabase
      .from('students')
      .upsert(fallbackProfile, { onConflict: 'id' })
      .select('*')
      .single();

    if (insertError) {
      console.error('Failed to provision student profile:', insertError.message);
      setStudent(null);
      return;
    }

    setStudent(inserted as StudentProfile);
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    let mounted = true;

    supabase.auth.getSession().then(async ({ data }) => {
      if (!mounted) return;
      setSession(data.session);
      setUser(data.session?.user ?? null);
      await ensureAndFetchStudentProfile(data.session?.user ?? null);
      if (mounted) setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      // Defer DB query slightly outside auth callback lock
      setTimeout(() => {
        ensureAndFetchStudentProfile(nextSession?.user ?? null).finally(() => {
          if (mounted) setLoading(false);
        });
      }, 0);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [ensureAndFetchStudentProfile]);

  const refreshProfile = useCallback(async () => {
    await ensureAndFetchStudentProfile(user);
  }, [ensureAndFetchStudentProfile, user]);

  const signUpStudent = async (payload: RegisterPayload) => {
    if (!isSupabaseConfigured) {
      throw new Error('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.');
    }

    const redirectUrl = `${window.location.origin}/login`;
    const { data, error } = await supabase.auth.signUp({
      email: payload.email.trim(),
      password: payload.password,
      options: {
        emailRedirectTo: redirectUrl,
        data: {
          name: payload.name.trim(),
          register_number: payload.register_number.trim().toUpperCase(),
          department: payload.department.trim(),
          college: payload.college.trim(),
          year_of_study: payload.year_of_study,
        },
      },
    });

    if (error) {
      throw new Error(error.message);
    }

    // If email confirmation is disabled in project settings, session exists immediately
    if (data.session && data.user) {
      await ensureAndFetchStudentProfile(data.user);
      return { needsEmailVerification: false };
    }

    return { needsEmailVerification: true };
  };

  const signInStudent = async (email: string, password: string) => {
    if (!isSupabaseConfigured) {
      throw new Error('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.');
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error) {
      if (error.message.toLowerCase().includes('email not confirmed')) {
        throw new Error('Please verify your email address before logging in. Check your inbox for the verification link.');
      }
      throw new Error(error.message);
    }

    if (data.user) {
      await ensureAndFetchStudentProfile(data.user);
    }
  };

  const signOutStudent = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setSession(null);
    setStudent(null);
  };

  const resendVerificationEmail = async (email: string) => {
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: email.trim(),
      options: {
        emailRedirectTo: `${window.location.origin}/login`,
      },
    });

    if (error) {
      throw new Error(error.message);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        student,
        loading,
        isConfigured: isSupabaseConfigured,
        refreshProfile,
        signUpStudent,
        signInStudent,
        signOutStudent,
        resendVerificationEmail,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
