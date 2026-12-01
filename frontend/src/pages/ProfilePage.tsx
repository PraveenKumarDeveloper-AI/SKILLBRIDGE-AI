import React, { useEffect, useState } from 'react';
import {
  Camera,
  KeyRound,
  Loader2,
  UserCircle,
} from 'lucide-react';
import { StatusBanner } from '../components/AuthShell';
import { useAuth } from '../contexts/AuthContext';
import {
  changeStudentPassword,
  updateStudentProfile,
  uploadStudentAvatar,
} from '../services/portalService';

const YEAR_OPTIONS = ['1st Year', '2nd Year', '3rd Year', '4th Year', 'Postgraduate'];

export function ProfilePage() {
  const { student, refreshProfile } = useAuth();

  const [profileForm, setProfileForm] = useState({
    name: '',
    department: '',
    college: '',
    year_of_study: '3rd Year',
    target_role: '',
    bio: '',
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [profileMsg, setProfileMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [passwords, setPasswords] = useState({ next: '', confirm: '' });
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordMsg, setPasswordMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (!student) return;
    setProfileForm({
      name: student.name || '',
      department: student.department || '',
      college: student.college || '',
      year_of_study: student.year_of_study || '3rd Year',
      target_role: student.target_role || '',
      bio: student.bio || '',
    });
  }, [student]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!student) return;
    setProfileMsg(null);

    if (!profileForm.name.trim() || !profileForm.department.trim() || !profileForm.college.trim()) {
      setProfileMsg({ type: 'error', text: 'Name, department, and college are required.' });
      return;
    }

    setSavingProfile(true);
    try {
      await updateStudentProfile(student.id, profileForm);
      await refreshProfile();
      setProfileMsg({ type: 'success', text: 'Student profile updated successfully.' });
    } catch (err) {
      setProfileMsg({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to update profile.',
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !student) return;
    setUploadingAvatar(true);
    setProfileMsg(null);
    try {
      await uploadStudentAvatar(student.id, file);
      await refreshProfile();
      setProfileMsg({ type: 'success', text: 'Profile photo updated.' });
    } catch (err) {
      setProfileMsg({
        type: 'error',
        text: err instanceof Error ? err.message : 'Avatar upload failed.',
      });
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handlePasswordUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordMsg(null);

    if (passwords.next.length < 8) {
      setPasswordMsg({ type: 'error', text: 'Password must be at least 8 characters.' });
      return;
    }
    if (passwords.next !== passwords.confirm) {
      setPasswordMsg({ type: 'error', text: 'Passwords do not match.' });
      return;
    }

    setSavingPassword(true);
    try {
      await changeStudentPassword(passwords.next);
      setPasswords({ next: '', confirm: '' });
      setPasswordMsg({ type: 'success', text: 'Password changed successfully.' });
    } catch (err) {
      setPasswordMsg({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to change password.',
      });
    } finally {
      setSavingPassword(false);
    }
  };

  if (!student) return null;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs flex flex-col sm:flex-row sm:items-center gap-5">
        <div className="relative h-20 w-20 shrink-0">
          {student.avatar_url ? (
            <img
              src={student.avatar_url}
              alt={student.name}
              className="h-20 w-20 rounded-2xl object-cover border border-slate-200"
            />
          ) : (
            <div className="h-20 w-20 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center text-2xl font-bold">
              {student.name.slice(0, 2).toUpperCase()}
            </div>
          )}
          <label className="absolute -bottom-2 -right-2 flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm hover:bg-indigo-700 cursor-pointer">
            {uploadingAvatar ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
            <input type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} />
          </label>
        </div>

        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">{student.name}</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Register No: <span className="font-semibold text-slate-800">{student.register_number}</span> •{' '}
            <span>{student.email}</span>
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {student.department} • {student.college} • {student.year_of_study}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Profile Details Form */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2 mb-4">
            <UserCircle className="h-5 w-5 text-indigo-600" />
            Academic & Profile Details
          </h2>

          <form onSubmit={handleSaveProfile} className="space-y-4">
            {profileMsg && <StatusBanner type={profileMsg.type} message={profileMsg.text} />}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500 mb-1">
                  Register Number (Locked)
                </label>
                <input
                  type="text"
                  disabled
                  value={student.register_number}
                  className="w-full rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2 text-sm text-slate-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500 mb-1">
                  Verified Email (Locked)
                </label>
                <input
                  type="email"
                  disabled
                  value={student.email}
                  className="w-full rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2 text-sm text-slate-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1">
                Full Name
              </label>
              <input
                type="text"
                required
                value={profileForm.name}
                onChange={(e) => setProfileForm((p) => ({ ...p, name: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1">
                  Department
                </label>
                <input
                  type="text"
                  required
                  value={profileForm.department}
                  onChange={(e) => setProfileForm((p) => ({ ...p, department: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1">
                  Year of Study
                </label>
                <select
                  value={profileForm.year_of_study}
                  onChange={(e) => setProfileForm((p) => ({ ...p, year_of_study: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm bg-white focus:border-indigo-500 focus:outline-none"
                >
                  {YEAR_OPTIONS.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1">
                College
              </label>
              <input
                type="text"
                required
                value={profileForm.college}
                onChange={(e) => setProfileForm((p) => ({ ...p, college: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1">
                Target Career Role
              </label>
              <input
                type="text"
                value={profileForm.target_role}
                onChange={(e) => setProfileForm((p) => ({ ...p, target_role: e.target.value }))}
                placeholder="e.g. Full-Stack Engineer, Data Analyst"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1">
                Learning Bio
              </label>
              <textarea
                rows={3}
                value={profileForm.bio}
                onChange={(e) => setProfileForm((p) => ({ ...p, bio: e.target.value }))}
                placeholder="Share your learning goals and areas of interest..."
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={savingProfile}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
            >
              {savingProfile && <Loader2 className="h-4 w-4 animate-spin" />}
              Save Profile Changes
            </button>
          </form>
        </section>

        {/* Right Column: Password Security */}
        <div className="space-y-6">
          {/* Change Password */}
          <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2 mb-4">
              <KeyRound className="h-5 w-5 text-indigo-600" />
              Change Password
            </h2>

            <form onSubmit={handlePasswordUpdate} className="space-y-3.5">
              {passwordMsg && <StatusBanner type={passwordMsg.type} message={passwordMsg.text} />}

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1">
                  New Password
                </label>
                <input
                  type="password"
                  value={passwords.next}
                  onChange={(e) => setPasswords((p) => ({ ...p, next: e.target.value }))}
                  placeholder="Min. 8 characters"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  value={passwords.confirm}
                  onChange={(e) => setPasswords((p) => ({ ...p, confirm: e.target.value }))}
                  placeholder="Repeat new password"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={savingPassword}
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60 cursor-pointer"
              >
                {savingPassword && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Update Password
              </button>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
}
