import React from 'react';
import {
  BarChart3,
  Calendar,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  History,
  Home,
  LayoutGrid,
  LogOut,
  Menu,
  PiggyBank,
  Receipt,
  Scale,
  Settings,
  User,
  Wallet,
} from 'lucide-react';
import { type NavRoute, useApp } from '../../context/AppContext';
import { formatMonthLabel, shiftMonthKey } from '../../lib/date';

const PRIMARY_NAV: Array<{
  route: NavRoute;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { route: 'home', label: 'Home', icon: Home },
  { route: 'expenses', label: 'Expenses', icon: Receipt },
  { route: 'categories', label: 'Categories', icon: LayoutGrid },
  { route: 'savings', label: 'Savings', icon: PiggyBank },
  { route: 'more', label: 'More', icon: Menu },
];

const MORE_NAV: Array<{
  route: NavRoute;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { route: 'reports', label: 'Reports', icon: BarChart3 },
  { route: 'history', label: 'Monthly History', icon: History },
  { route: 'money-check', label: 'Money Check', icon: Scale },
  { route: 'settings', label: 'Settings', icon: Settings },
  { route: 'profile', label: 'Profile', icon: User },
  { route: 'help', label: 'Help', icon: HelpCircle },
];

const MORE_SUBROUTES = new Set<NavRoute>([
  'more',
  'reports',
  'history',
  'money-check',
  'settings',
  'profile',
  'help',
]);

export function MonthSelector({ compact = false }: { compact?: boolean }) {
  const { selectedMonth, setSelectedMonth } = useApp();

  return (
    <div className="inline-flex items-center gap-1 rounded-xl border border-[#E2E8F0] bg-white px-1.5 py-1 shadow-2xs dark:border-[#1E293B] dark:bg-[#1E293B]">
      <button
        type="button"
        onClick={() => setSelectedMonth(shiftMonthKey(selectedMonth, -1))}
        className="rounded-lg p-1.5 text-[#64748B] transition-colors hover:bg-[#F1F5F9] hover:text-[#111827] dark:text-slate-400 dark:hover:bg-[#111827] dark:hover:text-white"
        aria-label="Previous month"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>
      <div className="flex items-center gap-1.5 px-2">
        {!compact && <Calendar className="h-3.5 w-3.5 text-[#2563EB]" />}
        <span className="min-w-[105px] text-center text-xs font-semibold text-[#111827] sm:text-sm dark:text-white">
          {formatMonthLabel(selectedMonth)}
        </span>
      </div>
      <button
        type="button"
        onClick={() => setSelectedMonth(shiftMonthKey(selectedMonth, 1))}
        className="rounded-lg p-1.5 text-[#64748B] transition-colors hover:bg-[#F1F5F9] hover:text-[#111827] dark:text-slate-400 dark:hover:bg-[#111827] dark:hover:text-white"
        aria-label="Next month"
      >
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { session, activeRoute, setActiveRoute, signOut } = useApp();

  return (
    <div className="flex min-h-screen bg-[#F8FAFC] text-[#111827] dark:bg-[#0B1120] dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:flex lg:w-64 lg:flex-col lg:border-r lg:border-[#E2E8F0] lg:bg-white dark:lg:border-[#1E293B] dark:lg:bg-[#111827]">
        {/* Brand */}
        <div className="flex h-16 items-center gap-3 border-b border-[#E2E8F0] px-6 dark:border-[#1E293B]">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#111827] text-white dark:bg-[#1E293B]">
            <Wallet className="h-5 w-5 text-[#34D399]" />
          </div>
          <div>
            <span className="text-base font-bold tracking-tight text-[#111827] dark:text-white">
              MyBudget
            </span>
            {session?.isDemoMode && (
              <span className="ml-2 rounded-md bg-[#F1F5F9] px-1.5 py-0.5 text-[10px] font-medium text-[#64748B] dark:bg-[#1E293B] dark:text-slate-400">
                Local
              </span>
            )}
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-5" aria-label="Main navigation">
          <div className="space-y-1">
            {PRIMARY_NAV.filter((item) => item.route !== 'more').map((item) => {
              const Icon = item.icon;
              const isActive = activeRoute === item.route;
              return (
                <button
                  key={item.route}
                  type="button"
                  onClick={() => setActiveRoute(item.route)}
                  className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[#2563EB] text-white shadow-xs'
                      : 'text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#111827] dark:text-slate-400 dark:hover:bg-[#1E293B] dark:hover:text-white'
                  }`}
                >
                  <Icon className="h-4.5 w-4.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          <div>
            <p className="mb-2 px-3.5 text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
              Insights & Tools
            </p>
            <div className="space-y-1">
              {MORE_NAV.map((item) => {
                const Icon = item.icon;
                const isActive = activeRoute === item.route;
                return (
                  <button
                    key={item.route}
                    type="button"
                    onClick={() => setActiveRoute(item.route)}
                    className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-[#2563EB] text-white shadow-xs'
                        : 'text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#111827] dark:text-slate-400 dark:hover:bg-[#1E293B] dark:hover:text-white'
                    }`}
                  >
                    <Icon className="h-4.5 w-4.5" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </nav>

        {/* User Footer */}
        <div className="border-t border-[#E2E8F0] p-4 dark:border-[#1E293B]">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setActiveRoute('profile')}
              className="flex min-w-0 items-center gap-2.5 text-left"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#2563EB]/10 text-sm font-semibold text-[#2563EB]">
                {session?.user.displayName.charAt(0).toUpperCase() || 'U'}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-[#111827] dark:text-white">
                  {session?.user.displayName}
                </p>
                <p className="truncate text-xs text-[#64748B] dark:text-slate-400">
                  {session?.user.email}
                </p>
              </div>
            </button>
            <button
              type="button"
              onClick={signOut}
              className="rounded-lg p-2 text-[#64748B] transition-colors hover:bg-[#F1F5F9] hover:text-[#EF6461] dark:hover:bg-[#1E293B]"
              title="Sign out"
              aria-label="Sign out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        {/* Mobile Top Header */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[#E2E8F0] bg-white/90 px-4 backdrop-blur-md lg:hidden dark:border-[#1E293B] dark:bg-[#111827]/90">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#111827] text-white dark:bg-[#1E293B]">
              <Wallet className="h-4 w-4 text-[#34D399]" />
            </div>
            <span className="text-base font-bold text-[#111827] dark:text-white">MyBudget</span>
          </div>
          <MonthSelector compact />
        </header>

        {/* Page Container */}
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-5 pb-24 sm:px-6 lg:px-8 lg:py-8 lg:pb-10">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation (5 Destinations) */}
      <nav
        className="fixed inset-x-0 bottom-0 z-30 border-t border-[#E2E8F0] bg-white/95 backdrop-blur-md lg:hidden dark:border-[#1E293B] dark:bg-[#111827]/95"
        aria-label="Mobile bottom navigation"
      >
        <div className="mx-auto grid max-w-lg grid-cols-5">
          {PRIMARY_NAV.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.route === 'more'
                ? MORE_SUBROUTES.has(activeRoute)
                : activeRoute === item.route;
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => setActiveRoute(item.route)}
                className={`flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-medium transition-colors ${
                  isActive
                    ? 'text-[#2563EB]'
                    : 'text-[#64748B] hover:text-[#111827] dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
