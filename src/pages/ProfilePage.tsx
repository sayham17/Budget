import React, { useState } from 'react';
import { Lock, LogOut, User } from 'lucide-react';
import { useApp } from '../context/AppContext';
import * as dataService from '../services/dataService';

export function ProfilePage() {
  const { session, updateProfileName, showToast, signOut } = useApp();

  const [displayName, setDisplayName] = useState(session?.user.displayName ?? '');
  const [savingName, setSavingName] = useState(false);

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPass, setSavingPass] = useState(false);

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) return;
    setSavingName(true);
    try {
      await updateProfileName(displayName);
    } finally {
      setSavingName(false);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      showToast('error', 'Password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast('error', 'Passwords do not match.');
      return;
    }
    setSavingPass(true);
    try {
      await dataService.updatePassword(newPassword);
      setNewPassword('');
      setConfirmPassword('');
      showToast('success', 'Password updated successfully.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to update password.');
    } finally {
      setSavingPass(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-[#111827] sm:text-2xl dark:text-white">
          Profile &amp; Account Security
        </h1>
        <p className="text-sm text-[#64748B] dark:text-slate-400">
          Manage your personal details and password
        </p>
      </div>

      {/* Profile Form */}
      <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 dark:border-[#1E293B] dark:bg-[#111827]">
        <div className="mb-4 flex items-center gap-2.5">
          <User className="h-5 w-5 text-[#2563EB]" />
          <h2 className="text-base font-semibold text-[#111827] dark:text-white">User Profile</h2>
        </div>

        <form onSubmit={handleSaveName} className="space-y-4">
          <div>
            <label
              htmlFor="profile-email"
              className="mb-1.5 block text-sm font-medium text-[#111827] dark:text-slate-200"
            >
              Email
            </label>
            <input
              id="profile-email"
              type="email"
              value={session?.user.email ?? ''}
              disabled
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#64748B] dark:border-[#1E293B] dark:bg-[#1E293B] dark:text-slate-400"
            />
          </div>

          <div>
            <label
              htmlFor="profile-name"
              className="mb-1.5 block text-sm font-medium text-[#111827] dark:text-slate-200"
            >
              Display Name
            </label>
            <input
              id="profile-name"
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-sm text-[#111827] focus:border-[#2563EB] focus:outline-none dark:border-[#1E293B] dark:bg-[#1E293B] dark:text-white"
              required
            />
          </div>

          <button
            type="submit"
            disabled={savingName}
            className="rounded-xl bg-[#2563EB] px-5 py-2 text-sm font-semibold text-white hover:bg-[#1d4ed8] disabled:opacity-60"
          >
            {savingName ? 'Saving...' : 'Update Profile'}
          </button>
        </form>
      </section>

      {/* Password Security */}
      <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 dark:border-[#1E293B] dark:bg-[#111827]">
        <div className="mb-4 flex items-center gap-2.5">
          <Lock className="h-5 w-5 text-[#2563EB]" />
          <h2 className="text-base font-semibold text-[#111827] dark:text-white">
            Change Password
          </h2>
        </div>

        <form onSubmit={handleUpdatePassword} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="new-pass"
                className="mb-1.5 block text-sm font-medium text-[#111827] dark:text-slate-200"
              >
                New Password
              </label>
              <input
                id="new-pass"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-sm text-[#111827] focus:border-[#2563EB] focus:outline-none dark:border-[#1E293B] dark:bg-[#1E293B] dark:text-white"
              />
            </div>
            <div>
              <label
                htmlFor="confirm-pass"
                className="mb-1.5 block text-sm font-medium text-[#111827] dark:text-slate-200"
              >
                Confirm New Password
              </label>
              <input
                id="confirm-pass"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                className="w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-sm text-[#111827] focus:border-[#2563EB] focus:outline-none dark:border-[#1E293B] dark:bg-[#1E293B] dark:text-white"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={savingPass}
            className="rounded-xl border border-[#E2E8F0] bg-white px-5 py-2 text-sm font-semibold text-[#111827] hover:bg-[#F8FAFC] dark:border-[#1E293B] dark:bg-[#1E293B] dark:text-white"
          >
            {savingPass ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      </section>

      <button
        type="button"
        onClick={signOut}
        className="inline-flex items-center gap-2 rounded-xl border border-[#EF6461]/30 bg-white px-5 py-2.5 text-sm font-semibold text-[#EF6461] hover:bg-[#EF6461]/10 dark:bg-[#111827]"
      >
        <LogOut className="h-4 w-4" />
        Sign Out
      </button>
    </div>
  );
}
