import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  ChevronRight,
  PiggyBank,
  Plus,
  SlidersHorizontal,
  TrendingUp,
} from 'lucide-react';
import { MonthSelector } from '../components/layout/AppShell';
import { CategoryIcon } from '../components/ui/CategoryIcon';
import { ProgressBar } from '../components/ui/ProgressBar';
import { useApp } from '../context/AppContext';
import { formatCurrency } from '../lib/currency';
import { formatDisplayDate, formatMonthLabel } from '../lib/date';

export function HomePage() {
  const {
    session,
    selectedMonth,
    monthlySummary,
    expenses,
    income,
    categories,
    currencySymbol,
    setActiveRoute,
    setAddExpenseOpen,
    setAddIncomeOpen,
    setManageBudgetOpen,
  } = useApp();

  const categoryMap = new Map(categories.map((c) => [c.id, c]));

  // Combine recent expenses and income for selected month, sorted newest first
  const recentTransactions = [
    ...expenses
      .filter((e) => e.monthKey === selectedMonth)
      .map((e) => ({
        id: e.id,
        type: 'expense' as const,
        title: e.description || categoryMap.get(e.categoryId ?? '')?.name || e.categoryNameSnapshot || 'Expense',
        subtitle: categoryMap.get(e.categoryId ?? '')?.name || e.categoryNameSnapshot || 'Uncategorized',
        icon: categoryMap.get(e.categoryId ?? '')?.icon || 'Tag',
        date: e.expenseDate,
        amountMinor: e.amountMinor,
        createdAt: e.createdAt,
      })),
    ...income
      .filter((i) => i.monthKey === selectedMonth)
      .map((i) => ({
        id: i.id,
        type: 'income' as const,
        title: i.description || i.source,
        subtitle: `Income • ${i.source}`,
        icon: 'TrendingUp',
        date: i.incomeDate,
        amountMinor: i.amountMinor,
        createdAt: i.createdAt,
      })),
  ]
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
    .slice(0, 6);

  const isOverspent = monthlySummary.remainingBudgetMinor < 0;
  const clampedProgress = Math.min(100, Math.max(0, monthlySummary.usagePercentage));

  let heroProgressColor = 'bg-[#34D399]';
  if (monthlySummary.usagePercentage > 100 || monthlySummary.usagePercentage === 100) {
    heroProgressColor = 'bg-[#EF6461]';
  } else if (monthlySummary.usagePercentage >= 80) {
    heroProgressColor = 'bg-[#F59E0B]';
  }

  return (
    <div className="space-y-6">
      {/* Desktop Top Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#111827] sm:text-2xl dark:text-white">
            Hello, {session?.user.displayName || 'there'}
          </h1>
          <p className="text-sm text-[#64748B] dark:text-slate-400">
            Your financial overview for {formatMonthLabel(selectedMonth)}
          </p>
        </div>
        <div className="hidden lg:block">
          <MonthSelector />
        </div>
      </div>

      {/* 7.1 Monthly Budget Overview Card (Midnight Navy) */}
      <section
        aria-label="Monthly budget overview"
        className="rounded-2xl bg-[#111827] p-5 text-white shadow-md sm:p-7 dark:border dark:border-[#1E293B]"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="inline-flex items-center rounded-full bg-[#1E293B] px-3 py-1 text-xs font-medium text-slate-300">
              {formatMonthLabel(selectedMonth)}
            </span>
            <p className="mt-4 text-xs font-medium uppercase tracking-wider text-slate-400">
              Remaining Budget
            </p>
            <p
              className={`mt-1 text-3xl font-bold tracking-tight tabular-nums sm:text-4xl ${
                isOverspent ? 'text-[#EF6461]' : 'text-[#34D399]'
              }`}
            >
              {formatCurrency(monthlySummary.remainingBudgetMinor, currencySymbol)}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setManageBudgetOpen(true)}
            className="rounded-xl bg-[#1E293B] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
          >
            {monthlySummary.budgetMinor > 0 ? 'Edit Budget' : 'Set Monthly Budget'}
          </button>
        </div>

        {/* Progress Bar */}
        <div className="mt-6 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-300">
            <span>
              Spent:{' '}
              <strong className="font-semibold text-white tabular-nums">
                {formatCurrency(monthlySummary.totalSpentMinor, currencySymbol)}
              </strong>
            </span>
            <span className="tabular-nums font-medium">
              {monthlySummary.budgetMinor > 0
                ? `${monthlySummary.usagePercentage}% used`
                : 'No budget set'}
            </span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#1E293B]">
            <div
              className={`h-full rounded-full transition-all duration-300 ${heroProgressColor}`}
              style={{ width: `${clampedProgress}%` }}
            />
          </div>
        </div>

        {/* Bottom Stats Row */}
        <div className="mt-6 grid grid-cols-3 gap-3 border-t border-[#1E293B] pt-4">
          <div>
            <p className="text-[11px] font-medium text-slate-400">Monthly Budget</p>
            <p className="mt-0.5 text-sm font-semibold tabular-nums text-white sm:text-base">
              {formatCurrency(monthlySummary.budgetMinor, currencySymbol)}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-medium text-slate-400">Total Spent</p>
            <p className="mt-0.5 text-sm font-semibold tabular-nums text-white sm:text-base">
              {formatCurrency(monthlySummary.totalSpentMinor, currencySymbol)}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-medium text-slate-400">Monthly Income</p>
            <p className="mt-0.5 text-sm font-semibold tabular-nums text-[#34D399] sm:text-base">
              {formatCurrency(monthlySummary.totalIncomeMinor, currencySymbol)}
            </p>
          </div>
        </div>
      </section>

      {/* 7.2 Quick Actions */}
      <section aria-label="Quick actions" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <button
          type="button"
          onClick={() => setAddExpenseOpen(true)}
          className="flex items-center gap-3 rounded-xl border border-[#E2E8F0] bg-white p-3.5 text-left transition-all hover:border-[#2563EB]/40 hover:shadow-xs dark:border-[#1E293B] dark:bg-[#111827] dark:hover:border-[#3B82F6]/40"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#2563EB] text-white">
            <Plus className="h-4.5 w-4.5" />
          </div>
          <div>
            <p className="text-sm font-semibold text-[#111827] dark:text-white">Add Expense</p>
            <p className="text-[11px] text-[#64748B] dark:text-slate-400">Record spending</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setAddIncomeOpen(true)}
          className="flex items-center gap-3 rounded-xl border border-[#E2E8F0] bg-white p-3.5 text-left transition-all hover:border-[#34D399]/60 hover:shadow-xs dark:border-[#1E293B] dark:bg-[#111827]"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#D1FAE5] text-[#059669]">
            <ArrowDownLeft className="h-4.5 w-4.5" />
          </div>
          <div>
            <p className="text-sm font-semibold text-[#111827] dark:text-white">Add Income</p>
            <p className="text-[11px] text-[#64748B] dark:text-slate-400">Record money in</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setManageBudgetOpen(true)}
          className="flex items-center gap-3 rounded-xl border border-[#E2E8F0] bg-white p-3.5 text-left transition-all hover:border-[#2563EB]/40 hover:shadow-xs dark:border-[#1E293B] dark:bg-[#111827]"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#F1F5F9] text-[#111827] dark:bg-[#1E293B] dark:text-white">
            <SlidersHorizontal className="h-4.5 w-4.5" />
          </div>
          <div>
            <p className="text-sm font-semibold text-[#111827] dark:text-white">Manage Budget</p>
            <p className="text-[11px] text-[#64748B] dark:text-slate-400">Set monthly limit</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveRoute('savings')}
          className="flex items-center gap-3 rounded-xl border border-[#E2E8F0] bg-white p-3.5 text-left transition-all hover:border-[#34D399]/60 hover:shadow-xs dark:border-[#1E293B] dark:bg-[#111827]"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#D1FAE5] text-[#059669]">
            <PiggyBank className="h-4.5 w-4.5" />
          </div>
          <div>
            <p className="text-sm font-semibold text-[#111827] dark:text-white">Savings</p>
            <p className="text-[11px] text-[#64748B] dark:text-slate-400">View your goals</p>
          </div>
        </button>
      </section>

      {/* Spending Alerts */}
      {monthlySummary.alerts.length > 0 && (
        <section aria-label="Spending alerts" className="space-y-2">
          {monthlySummary.alerts.slice(0, 3).map((alert) => {
            const isOver = alert.severity === 'overspent' || alert.severity === 'reached';
            return (
              <div
                key={alert.id}
                className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm ${
                  isOver
                    ? 'border-[#EF6461]/30 bg-[#EF6461]/10 text-[#991b1b] dark:text-[#fca5a5]'
                    : 'border-[#F59E0B]/30 bg-[#F59E0B]/10 text-[#92400e] dark:text-[#fcd34d]'
                }`}
              >
                <AlertTriangle
                  className={`mt-0.5 h-4 w-4 shrink-0 ${
                    isOver ? 'text-[#EF6461]' : 'text-[#F59E0B]'
                  }`}
                />
                <p className="font-medium">{alert.message}</p>
              </div>
            );
          })}
        </section>
      )}

      {/* Main Grid: Category Overview & Recent Transactions */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* 7.3 Category Overview */}
        <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 dark:border-[#1E293B] dark:bg-[#111827]">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-[#111827] dark:text-white">
                Category Overview
              </h2>
              <p className="text-xs text-[#64748B] dark:text-slate-400">
                Allocated: {formatCurrency(monthlySummary.totalAllocatedMinor, currencySymbol)}
                {monthlySummary.budgetMinor > 0 && (
                  <>
                    {' '}
                    • Unallocated:{' '}
                    <span
                      className={
                        monthlySummary.unallocatedBudgetMinor < 0
                          ? 'font-medium text-[#EF6461]'
                          : 'font-medium text-[#111827] dark:text-slate-200'
                      }
                    >
                      {formatCurrency(monthlySummary.unallocatedBudgetMinor, currencySymbol)}
                    </span>
                  </>
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveRoute('categories')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:underline"
            >
              Manage <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {monthlySummary.categories.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#E2E8F0] p-6 text-center dark:border-[#1E293B]">
              <p className="text-sm font-medium text-[#111827] dark:text-white">
                No categories yet
              </p>
              <p className="mt-1 text-xs text-[#64748B] dark:text-slate-400">
                Create your own spending categories and allocate budgets manually.
              </p>
              <button
                type="button"
                onClick={() => setActiveRoute('categories')}
                className="mt-3 rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1d4ed8]"
              >
                Create First Category
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {monthlySummary.categories.map((cs) => {
                const isCatOver = cs.remainingMinor < 0;
                const isNear = !isCatOver && cs.usagePercentage >= 80 && cs.allocatedMinor > 0;
                return (
                  <div key={cs.category.id} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#F1F5F9] text-[#111827] dark:bg-[#1E293B] dark:text-slate-200">
                          <CategoryIcon name={cs.category.icon} className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="truncate text-sm font-medium text-[#111827] dark:text-white">
                              {cs.category.name}
                            </p>
                            {isCatOver && (
                              <span className="rounded bg-[#EF6461]/15 px-1.5 py-0.5 text-[10px] font-semibold text-[#EF6461]">
                                Over
                              </span>
                            )}
                            {isNear && (
                              <span className="rounded bg-[#F59E0B]/15 px-1.5 py-0.5 text-[10px] font-semibold text-[#F59E0B]">
                                {Math.round(cs.usagePercentage)}%
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-[#64748B] tabular-nums dark:text-slate-400">
                            {formatCurrency(cs.spentMinor, currencySymbol)} of{' '}
                            {formatCurrency(cs.allocatedMinor, currencySymbol)}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p
                          className={`text-sm font-semibold tabular-nums ${
                            isCatOver
                              ? 'text-[#EF6461]'
                              : 'text-[#111827] dark:text-slate-100'
                          }`}
                        >
                          {formatCurrency(cs.remainingMinor, currencySymbol)}
                        </p>
                        <p className="text-[11px] text-[#64748B] dark:text-slate-400">left</p>
                      </div>
                    </div>
                    <ProgressBar percentage={cs.usagePercentage} />
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* 7.4 Recent Transactions */}
        <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 dark:border-[#1E293B] dark:bg-[#111827]">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-[#111827] dark:text-white">
                Recent Transactions
              </h2>
              <p className="text-xs text-[#64748B] dark:text-slate-400">
                Latest activity in {formatMonthLabel(selectedMonth)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveRoute('expenses')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:underline"
            >
              View all <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {recentTransactions.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#E2E8F0] p-6 text-center dark:border-[#1E293B]">
              <p className="text-sm font-medium text-[#111827] dark:text-white">
                No transactions this month
              </p>
              <p className="mt-1 text-xs text-[#64748B] dark:text-slate-400">
                Tap &ldquo;Add Expense&rdquo; or &ldquo;Add Income&rdquo; to record your first entry.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B]">
              {recentTransactions.map((tx) => (
                <div key={`${tx.type}-${tx.id}`} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                        tx.type === 'income'
                          ? 'bg-[#D1FAE5] text-[#059669]'
                          : 'bg-[#F1F5F9] text-[#111827] dark:bg-[#1E293B] dark:text-slate-200'
                      }`}
                    >
                      {tx.type === 'income' ? (
                        <TrendingUp className="h-4 w-4" />
                      ) : (
                        <CategoryIcon name={tx.icon} className="h-4 w-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-[#111827] dark:text-white">
                        {tx.title}
                      </p>
                      <p className="truncate text-xs text-[#64748B] dark:text-slate-400">
                        {tx.subtitle} • {formatDisplayDate(tx.date)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 text-right">
                    {tx.type === 'income' ? (
                      <span className="inline-flex items-center text-sm font-semibold tabular-nums text-[#059669] dark:text-[#34D399]">
                        +{formatCurrency(tx.amountMinor, currencySymbol)}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-0.5 text-sm font-semibold tabular-nums text-[#111827] dark:text-white">
                        <ArrowUpRight className="h-3.5 w-3.5 text-[#EF6461]" />
                        {formatCurrency(tx.amountMinor, currencySymbol)}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
