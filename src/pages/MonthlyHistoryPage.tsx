import { useMemo } from 'react';
import { Calendar, ChevronRight, Plus } from 'lucide-react';
import { ProgressBar } from '../components/ui/ProgressBar';
import { useApp } from '../context/AppContext';
import { calculateUsagePercentage } from '../lib/calculations';
import { formatCurrency } from '../lib/currency';
import { formatMonthLabel, getCurrentMonthKey, shiftMonthKey } from '../lib/date';

export function MonthlyHistoryPage() {
  const {
    monthlyBudgets,
    expenses,
    income,
    currencySymbol,
    timezone,
    setSelectedMonth,
    setActiveRoute,
    setManageBudgetOpen,
  } = useApp();

  const currentMonth = getCurrentMonthKey(timezone);

  const monthList = useMemo(() => {
    const keys = new Set<string>([
      currentMonth,
      shiftMonthKey(currentMonth, 1),
      shiftMonthKey(currentMonth, -1),
    ]);
    monthlyBudgets.forEach((b) => keys.add(b.monthKey));
    expenses.forEach((e) => keys.add(e.monthKey));
    income.forEach((i) => keys.add(i.monthKey));

    return Array.from(keys)
      .sort((a, b) => b.localeCompare(a))
      .map((monthKey) => {
        const budget = monthlyBudgets.find((b) => b.monthKey === monthKey);
        const budgetMinor = budget?.amountMinor ?? 0;
        const spentMinor = expenses
          .filter((e) => e.monthKey === monthKey)
          .reduce((s, e) => s + e.amountMinor, 0);
        const incomeMinor = income
          .filter((i) => i.monthKey === monthKey)
          .reduce((s, i) => s + i.amountMinor, 0);
        const remainingMinor = budgetMinor - spentMinor;
        const usagePercentage = calculateUsagePercentage(spentMinor, budgetMinor);

        return {
          monthKey,
          budgetMinor,
          spentMinor,
          incomeMinor,
          remainingMinor,
          usagePercentage,
          notes: budget?.notes,
        };
      });
  }, [currentMonth, monthlyBudgets, expenses, income]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#111827] sm:text-2xl dark:text-white">
            Monthly History
          </h1>
          <p className="text-sm text-[#64748B] dark:text-slate-400">
            Review past months or set budgets for upcoming months
          </p>
        </div>
        <button
          type="button"
          onClick={() => setManageBudgetOpen(true)}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1d4ed8]"
        >
          <Plus className="h-4 w-4" />
          Set Month Budget
        </button>
      </div>

      <div className="space-y-3">
        {monthList.map((m) => {
          const isCurrent = m.monthKey === currentMonth;
          const isFuture = m.monthKey > currentMonth;
          const isOver = m.remainingMinor < 0;

          return (
            <div
              key={m.monthKey}
              className="rounded-2xl border border-[#E2E8F0] bg-white p-5 transition-colors hover:border-[#2563EB]/40 dark:border-[#1E293B] dark:bg-[#111827]"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F1F5F9] text-[#111827] dark:bg-[#1E293B] dark:text-white">
                    <Calendar className="h-5 w-5 text-[#2563EB]" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-base font-semibold text-[#111827] dark:text-white">
                        {formatMonthLabel(m.monthKey)}
                      </h2>
                      {isCurrent && (
                        <span className="rounded-full bg-[#2563EB]/10 px-2 py-0.5 text-[11px] font-semibold text-[#2563EB]">
                          Current
                        </span>
                      )}
                      {isFuture && (
                        <span className="rounded-full bg-[#D1FAE5] px-2 py-0.5 text-[11px] font-semibold text-[#059669]">
                          Upcoming
                        </span>
                      )}
                    </div>
                    {m.notes && (
                      <p className="text-xs text-[#64748B] dark:text-slate-400">{m.notes}</p>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedMonth(m.monthKey);
                    setActiveRoute('home');
                  }}
                  className="inline-flex items-center gap-1 rounded-xl border border-[#E2E8F0] px-3 py-1.5 text-xs font-semibold text-[#111827] hover:bg-[#F8FAFC] dark:border-[#1E293B] dark:text-white dark:hover:bg-[#1E293B]"
                >
                  Open Month <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="mt-4 space-y-2">
                <ProgressBar percentage={m.usagePercentage} />
                <div className="grid grid-cols-2 gap-3 pt-1 text-xs sm:grid-cols-4">
                  <div>
                    <span className="text-[#64748B] dark:text-slate-400">Budget: </span>
                    <strong className="tabular-nums text-[#111827] dark:text-white">
                      {formatCurrency(m.budgetMinor, currencySymbol)}
                    </strong>
                  </div>
                  <div>
                    <span className="text-[#64748B] dark:text-slate-400">Spent: </span>
                    <strong className="tabular-nums text-[#111827] dark:text-white">
                      {formatCurrency(m.spentMinor, currencySymbol)}
                    </strong>
                  </div>
                  <div>
                    <span className="text-[#64748B] dark:text-slate-400">Remaining: </span>
                    <strong
                      className={`tabular-nums ${
                        isOver ? 'text-[#EF6461]' : 'text-[#059669] dark:text-[#34D399]'
                      }`}
                    >
                      {formatCurrency(m.remainingMinor, currencySymbol)}
                    </strong>
                  </div>
                  <div>
                    <span className="text-[#64748B] dark:text-slate-400">Income: </span>
                    <strong className="tabular-nums text-[#059669] dark:text-[#34D399]">
                      {formatCurrency(m.incomeMinor, currencySymbol)}
                    </strong>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
