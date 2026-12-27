import React, { useEffect, useState } from 'react';
import { Bell, Globe, Moon, Sun } from 'lucide-react';
import { useApp } from '../context/AppContext';

const CURRENCY_OPTIONS = [
  { code: 'BDT', symbol: '৳', label: 'Bangladeshi Taka (৳ BDT)' },
  { code: 'USD', symbol: '$', label: 'US Dollar ($ USD)' },
  { code: 'EUR', symbol: '€', label: 'Euro (€ EUR)' },
  { code: 'GBP', symbol: '£', label: 'British Pound (£ GBP)' },
  { code: 'INR', symbol: '₹', label: 'Indian Rupee (₹ INR)' },
];

const TIMEZONE_OPTIONS = [
  'Asia/Dhaka',
  'Asia/Kolkata',
  'UTC',
  'Europe/London',
  'America/New_York',
];

export function SettingsPage() {
  const { preferences, savePreferences } = useApp();

  const [currencyCode, setCurrencyCode] = useState('BDT');
  const [timezone, setTimezone] = useState('Asia/Dhaka');
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [notify80, setNotify80] = useState(true);
  const [notify100, setNotify100] = useState(true);
  const [notifyOver, setNotifyOver] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!preferences) return;
    setCurrencyCode(preferences.currencyCode);
    setTimezone(preferences.timezone);
    setTheme(preferences.theme);
    setNotify80(preferences.notify80Percent);
    setNotify100(preferences.notify100Percent);
    setNotifyOver(preferences.notifyOverspending);
  }, [preferences]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const curr = CURRENCY_OPTIONS.find((c) => c.code === currencyCode) ?? CURRENCY_OPTIONS[0];
      await savePreferences({
        currencyCode: curr.code,
        currencySymbol: curr.symbol,
        timezone,
        theme,
        notify80Percent: notify80,
        notify100Percent: notify100,
        notifyOverspending: notifyOver,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-[#111827] sm:text-2xl dark:text-white">
          Settings
        </h1>
        <p className="text-sm text-[#64748B] dark:text-slate-400">
          Customize currency, timezone, theme, and spending alerts
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Currency & Region */}
        <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 dark:border-[#1E293B] dark:bg-[#111827]">
          <div className="mb-4 flex items-center gap-2.5">
            <Globe className="h-5 w-5 text-[#2563EB]" />
            <h2 className="text-base font-semibold text-[#111827] dark:text-white">
              Currency &amp; Timezone
            </h2>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="pref-currency"
                className="mb-1.5 block text-sm font-medium text-[#111827] dark:text-slate-200"
              >
                Currency
              </label>
              <select
                id="pref-currency"
                value={currencyCode}
                onChange={(e) => setCurrencyCode(e.target.value)}
                className="w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-sm text-[#111827] focus:border-[#2563EB] focus:outline-none dark:border-[#1E293B] dark:bg-[#1E293B] dark:text-white"
              >
                {CURRENCY_OPTIONS.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="pref-timezone"
                className="mb-1.5 block text-sm font-medium text-[#111827] dark:text-slate-200"
              >
                Timezone
              </label>
              <select
                id="pref-timezone"
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-sm text-[#111827] focus:border-[#2563EB] focus:outline-none dark:border-[#1E293B] dark:bg-[#1E293B] dark:text-white"
              >
                {TIMEZONE_OPTIONS.map((tz) => (
                  <option key={tz} value={tz}>
                    {tz}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </section>

        {/* Theme */}
        <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 dark:border-[#1E293B] dark:bg-[#111827]">
          <h2 className="mb-3 text-base font-semibold text-[#111827] dark:text-white">
            Appearance
          </h2>
          <div className="grid grid-cols-2 gap-3 sm:max-w-sm">
            <button
              type="button"
              onClick={() => setTheme('light')}
              className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition-colors ${
                theme === 'light'
                  ? 'border-[#2563EB] bg-[#2563EB]/10 text-[#2563EB]'
                  : 'border-[#E2E8F0] text-[#64748B] dark:border-[#1E293B] dark:text-slate-300'
              }`}
            >
              <Sun className="h-4 w-4" />
              Light (Default)
            </button>
            <button
              type="button"
              onClick={() => setTheme('dark')}
              className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition-colors ${
                theme === 'dark'
                  ? 'border-[#2563EB] bg-[#2563EB]/10 text-[#2563EB]'
                  : 'border-[#E2E8F0] text-[#64748B] dark:border-[#1E293B] dark:text-slate-300'
              }`}
            >
              <Moon className="h-4 w-4" />
              Midnight Dark
            </button>
          </div>
        </section>

        {/* Alerts */}
        <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 dark:border-[#1E293B] dark:bg-[#111827]">
          <div className="mb-4 flex items-center gap-2.5">
            <Bell className="h-5 w-5 text-[#2563EB]" />
            <h2 className="text-base font-semibold text-[#111827] dark:text-white">
              Spending Alerts
            </h2>
          </div>

          <div className="space-y-3">
            <label className="flex items-center justify-between gap-3 text-sm">
              <span className="text-[#111827] dark:text-slate-200">
                Warn when spending reaches 80% of budget
              </span>
              <input
                type="checkbox"
                checked={notify80}
                onChange={(e) => setNotify80(e.target.checked)}
                className="h-4 w-4 rounded accent-[#2563EB]"
              />
            </label>
            <label className="flex items-center justify-between gap-3 text-sm">
              <span className="text-[#111827] dark:text-slate-200">
                Notify when spending reaches 100% of budget
              </span>
              <input
                type="checkbox"
                checked={notify100}
                onChange={(e) => setNotify100(e.target.checked)}
                className="h-4 w-4 rounded accent-[#2563EB]"
              />
            </label>
            <label className="flex items-center justify-between gap-3 text-sm">
              <span className="text-[#111827] dark:text-slate-200">
                Show overspending warning above 100%
              </span>
              <input
                type="checkbox"
                checked={notifyOver}
                onChange={(e) => setNotifyOver(e.target.checked)}
                className="h-4 w-4 rounded accent-[#2563EB]"
              />
            </label>
          </div>
        </section>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-[#2563EB] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#1d4ed8] disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </form>
    </div>
  );
}
