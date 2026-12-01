import React from 'react';
import { Sparkles, AlertTriangle, CheckCircle2, ShieldCheck, BarChart3, Map } from 'lucide-react';
import { isSupabaseConfigured } from '../lib/supabase';

interface AuthShellProps {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}

export function AuthShell({ title, subtitle, children }: AuthShellProps) {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      {/* Left Brand Panel */}
      <div className="hidden lg:flex lg:w-5/12 xl:w-1/2 bg-gradient-to-br from-indigo-700 via-indigo-600 to-violet-700 text-white p-12 flex-col justify-between relative overflow-hidden">
        <div className="absolute -top-24 -right-24 h-80 w-80 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-indigo-400/20 blur-3xl" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15 backdrop-blur-sm border border-white/20">
            <Sparkles className="h-6 w-6 text-white" />
          </div>
          <div>
            <p className="text-xl font-bold tracking-tight">SKILLBRIDGE AI</p>
            <p className="text-xs font-medium text-indigo-100">Student Skill Intelligence Portal</p>
          </div>
        </div>

        <div className="relative z-10 max-w-md space-y-6">
          <h1 className="text-3xl xl:text-4xl font-extrabold leading-tight">
            Bridge the gap between classroom theory and industry readiness.
          </h1>
          <p className="text-indigo-100 text-sm leading-relaxed">
            Assess your technical and soft skills, uncover real skill gaps, follow a personalized learning roadmap, and download comprehensive skill reports.
          </p>

          <div className="space-y-3 pt-2">
            <div className="flex items-center gap-3 text-sm text-indigo-50">
              <ShieldCheck className="h-5 w-5 text-emerald-300 shrink-0" />
              <span>Verified student profiles with secure Supabase RLS</span>
            </div>
            <div className="flex items-center gap-3 text-sm text-indigo-50">
              <BarChart3 className="h-5 w-5 text-emerald-300 shrink-0" />
              <span>Deterministic technical & non-technical skill scoring</span>
            </div>
            <div className="flex items-center gap-3 text-sm text-indigo-50">
              <Map className="h-5 w-5 text-emerald-300 shrink-0" />
              <span>Actionable learning roadmap & downloadable PDF reports</span>
            </div>
          </div>
        </div>

        <p className="relative z-10 text-xs text-indigo-200">
          Student-Only Portal • Powered by React, TypeScript, Tailwind CSS & Supabase
        </p>
      </div>

      {/* Right Form Panel */}
      <div className="flex-1 flex items-center justify-center p-4 sm:p-8 lg:p-12">
        <div className="w-full max-w-md space-y-6">
          <div className="lg:hidden flex items-center gap-2.5 justify-center">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <Sparkles className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold text-slate-900">SKILLBRIDGE AI</span>
          </div>

          {!isSupabaseConfigured && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900 flex items-start gap-2.5">
              <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Supabase environment variables missing</p>
                <p className="mt-1">
                  Copy <code className="font-mono bg-amber-100 px-1 rounded">.env.example</code> to{' '}
                  <code className="font-mono bg-amber-100 px-1 rounded">.env</code> and set{' '}
                  <code className="font-mono">VITE_SUPABASE_URL</code> and{' '}
                  <code className="font-mono">VITE_SUPABASE_ANON_KEY</code>.
                </p>
              </div>
            </div>
          )}

          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 sm:p-8 shadow-sm">
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-slate-900">{title}</h2>
              <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
            </div>
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}

export function StatusBanner({
  type,
  message,
}: {
  type: 'error' | 'success';
  message: string;
}) {
  if (!message) return null;
  const isError = type === 'error';
  return (
    <div
      className={`rounded-xl border p-3.5 text-sm flex items-start gap-2.5 ${
        isError
          ? 'border-rose-200 bg-rose-50 text-rose-800'
          : 'border-emerald-200 bg-emerald-50 text-emerald-800'
      }`}
    >
      {isError ? (
        <AlertTriangle className="h-4.5 w-4.5 shrink-0 mt-0.5 text-rose-600" />
      ) : (
        <CheckCircle2 className="h-4.5 w-4.5 shrink-0 mt-0.5 text-emerald-600" />
      )}
      <span>{message}</span>
    </div>
  );
}
