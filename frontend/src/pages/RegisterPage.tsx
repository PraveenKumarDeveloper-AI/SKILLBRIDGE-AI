import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { MailCheck, Loader2 } from 'lucide-react';
import { AuthShell, StatusBanner } from '../components/AuthShell';
import { useAuth } from '../contexts/AuthContext';

const YEAR_OPTIONS = ['1st Year', '2nd Year', '3rd Year', '4th Year', 'Postgraduate'];

export function RegisterPage() {
  const { signUpStudent, resendVerificationEmail } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    register_number: '',
    email: '',
    department: '',
    college: '',
    year_of_study: '3rd Year',
    password: '',
    confirmPassword: '',
  });

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [verificationEmailSent, setVerificationEmailSent] = useState(false);
  const [resendMessage, setResendMessage] = useState('');

  const updateField = (field: keyof typeof form, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const validate = (): string | null => {
    if (!form.name.trim()) return 'Full name is required.';
    if (!form.register_number.trim() || form.register_number.trim().length < 3) {
      return 'Valid register number is required.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      return 'Please enter a valid email address.';
    }
    if (!form.department.trim()) return 'Department is required.';
    if (!form.college.trim()) return 'College name is required.';
    if (!form.year_of_study) return 'Year of study is required.';
    if (form.password.length < 8) {
      return 'Password must be at least 8 characters long.';
    }
    if (form.password !== form.confirmPassword) {
      return 'Passwords do not match.';
    }
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setResendMessage('');

    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    setSubmitting(true);
    try {
      const { needsEmailVerification } = await signUpStudent({
        name: form.name,
        register_number: form.register_number,
        email: form.email,
        department: form.department,
        college: form.college,
        year_of_study: form.year_of_study,
        password: form.password,
      });

      if (needsEmailVerification) {
        setVerificationEmailSent(true);
      } else {
        navigate('/dashboard');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    setError('');
    setResendMessage('');
    try {
      await resendVerificationEmail(form.email);
      setResendMessage('Verification email resent! Check your inbox and spam folder.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to resend verification email.');
    }
  };

  if (verificationEmailSent) {
    return (
      <AuthShell
        title="Verify your email"
        subtitle="One quick step before accessing your student portal."
      >
        <div className="space-y-4 text-center py-2">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
            <MailCheck className="h-7 w-7" />
          </div>
          <p className="text-sm text-slate-600 leading-relaxed">
            We sent a verification link to{' '}
            <span className="font-semibold text-slate-900">{form.email}</span>. Click the link in
            your email to activate your account, then sign in.
          </p>

          <StatusBanner type="error" message={error} />
          <StatusBanner type="success" message={resendMessage} />

          <div className="pt-2 space-y-3">
            <Link
              to="/login"
              className="block w-full rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors"
            >
              Go to Student Login
            </Link>
            <button
              type="button"
              onClick={handleResend}
              className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Resend Verification Email
            </button>
          </div>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Create Student Account"
      subtitle="Register with your academic details to begin your skill assessment."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <StatusBanner type="error" message={error} />

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1.5">
            Full Name *
          </label>
          <input
            type="text"
            required
            value={form.name}
            onChange={(e) => updateField('name', e.target.value)}
            placeholder="e.g. Aarav Sharma"
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1.5">
              Register Number *
            </label>
            <input
              type="text"
              required
              value={form.register_number}
              onChange={(e) => updateField('register_number', e.target.value)}
              placeholder="e.g. 22CS1045"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm uppercase focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1.5">
              Year of Study *
            </label>
            <select
              value={form.year_of_study}
              onChange={(e) => updateField('year_of_study', e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm bg-white focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              {YEAR_OPTIONS.map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1.5">
            Student Email *
          </label>
          <input
            type="email"
            required
            value={form.email}
            onChange={(e) => updateField('email', e.target.value)}
            placeholder="student@college.edu"
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1.5">
              Department *
            </label>
            <input
              type="text"
              required
              value={form.department}
              onChange={(e) => updateField('department', e.target.value)}
              placeholder="e.g. Computer Science"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1.5">
              College *
            </label>
            <input
              type="text"
              required
              value={form.college}
              onChange={(e) => updateField('college', e.target.value)}
              placeholder="e.g. National Tech Institute"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1.5">
              Password *
            </label>
            <input
              type="password"
              required
              value={form.password}
              onChange={(e) => updateField('password', e.target.value)}
              placeholder="Min. 8 characters"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1.5">
              Confirm Password *
            </label>
            <input
              type="password"
              required
              value={form.confirmPassword}
              onChange={(e) => updateField('confirmPassword', e.target.value)}
              placeholder="Repeat password"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60 transition-colors cursor-pointer"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          {submitting ? 'Creating Account...' : 'Create Student Account'}
        </button>

        <p className="text-center text-sm text-slate-500 pt-1">
          Already registered?{' '}
          <Link to="/login" className="font-semibold text-indigo-600 hover:text-indigo-700">
            Sign in
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}
