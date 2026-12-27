import {
  BarChart3,
  ChevronRight,
  HelpCircle,
  History,
  LogOut,
  Scale,
  Settings,
  User,
} from 'lucide-react';
import { type NavRoute, useApp } from '../context/AppContext';

const ITEMS: Array<{
  route: NavRoute;
  title: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    route: 'reports',
    title: 'Reports & Analytics',
    desc: 'Charts, spending trends, and category breakdowns',
    icon: BarChart3,
  },
  {
    route: 'history',
    title: 'Monthly History',
    desc: 'Compare past and upcoming monthly budgets',
    icon: History,
  },
  {
    route: 'money-check',
    title: 'Money Check',
    desc: 'Compare expected balance with your actual cash',
    icon: Scale,
  },
  {
    route: 'settings',
    title: 'Settings',
    desc: 'Currency, timezone, theme, and alert preferences',
    icon: Settings,
  },
  {
    route: 'profile',
    title: 'Profile & Security',
    desc: 'Manage your display name and password',
    icon: User,
  },
  {
    route: 'help',
    title: 'Help & Guide',
    desc: 'Simple tips for getting the most out of MyBudget',
    icon: HelpCircle,
  },
];

export function MorePage() {
  const { setActiveRoute, signOut } = useApp();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-[#111827] sm:text-2xl dark:text-white">
          More
        </h1>
        <p className="text-sm text-[#64748B] dark:text-slate-400">
          Analytics, balance checks, and account settings
        </p>
      </div>

      <div className="divide-y divide-[#E2E8F0] rounded-2xl border border-[#E2E8F0] bg-white dark:divide-[#1E293B] dark:border-[#1E293B] dark:bg-[#111827]">
        {ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.route}
              type="button"
              onClick={() => setActiveRoute(item.route)}
              className="flex w-full items-center justify-between gap-4 px-4 py-4 text-left transition-colors hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B]/60"
            >
              <div className="flex items-center gap-3.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F1F5F9] text-[#111827] dark:bg-[#1E293B] dark:text-white">
                  <Icon className="h-5 w-5 text-[#2563EB]" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#111827] dark:text-white">
                    {item.title}
                  </p>
                  <p className="text-xs text-[#64748B] dark:text-slate-400">{item.desc}</p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 text-[#94A3B8]" />
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={signOut}
        className="flex w-full items-center justify-center gap-2 rounded-2xl border border-[#EF6461]/30 bg-white px-4 py-3 text-sm font-semibold text-[#EF6461] transition-colors hover:bg-[#EF6461]/10 dark:bg-[#111827]"
      >
        <LogOut className="h-4 w-4" />
        Sign Out
      </button>
    </div>
  );
}
