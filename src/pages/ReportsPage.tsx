import { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { MonthSelector } from '../components/layout/AppShell';
import { useApp } from '../context/AppContext';
import { calculateMonthlySummary, calculateMonthlyTrend } from '../lib/calculations';
import { formatCurrency } from '../lib/currency';
import { formatMonthLabel, formatMonthShort, shiftMonthKey } from '../lib/date';

const CHART_COLORS = ['#2563EB', '#34D399', '#3B82F6', '#F59E0B', '#EF6461', '#64748B', '#1E293B'];

export function ReportsPage() {
  const {
    selectedMonth,
    monthlySummary,
    monthlyBudgets,
    categories,
    expenses,
    income,
    currencySymbol,
    timezone,
  } = useApp();

  const prevMonthKey = shiftMonthKey(selectedMonth, -1);
  const prevSummary = useMemo(
    () =>
      calculateMonthlySummary({
        monthKey: prevMonthKey,
        monthlyBudgets,
        categories,
        expenses,
        income,
        currencySymbol,
        timezone,
      }),
    [prevMonthKey, monthlyBudgets, categories, expenses, income, currencySymbol, timezone]
  );

  const trendData = useMemo(() => {
    const raw = calculateMonthlyTrend({
      endMonthKey: selectedMonth,
      monthsCount: 6,
      monthlyBudgets,
      expenses,
      income,
    });
    return raw.map((r) => ({
      name: formatMonthShort(r.monthKey),
      Budget: Math.round(r.budgetMinor / 100),
      Spent: Math.round(r.spentMinor / 100),
      Income: Math.round(r.incomeMinor / 100),
    }));
  }, [selectedMonth, monthlyBudgets, expenses, income]);

  const categoryBreakdown = useMemo(
    () =>
      monthlySummary.categories
        .filter((c) => c.spentMinor > 0)
        .map((c) => ({
          name: c.category.name,
          value: Math.round(c.spentMinor / 100),
          spentMinor: c.spentMinor,
          budget: Math.round(c.allocatedMinor / 100),
        })),
    [monthlySummary.categories]
  );

  const categoryBudgetVsActual = useMemo(
    () =>
      monthlySummary.categories.map((c) => ({
        name: c.category.name.length > 12 ? `${c.category.name.slice(0, 11)}…` : c.category.name,
        Budget: Math.round(c.allocatedMinor / 100),
        Spent: Math.round(c.spentMinor / 100),
      })),
    [monthlySummary.categories]
  );

  const spendingDiffMinor = monthlySummary.totalSpentMinor - prevSummary.totalSpentMinor;
  const hasAnyData =
    monthlySummary.totalSpentMinor > 0 ||
    monthlySummary.totalIncomeMinor > 0 ||
    monthlySummary.budgetMinor > 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#111827] sm:text-2xl dark:text-white">
            Monthly Reports
          </h1>
          <p className="text-sm text-[#64748B] dark:text-slate-400">
            Real financial insights for {formatMonthLabel(selectedMonth)}
          </p>
        </div>
        <div className="hidden lg:block">
          <MonthSelector />
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4 dark:border-[#1E293B] dark:bg-[#111827]">
          <p className="text-xs font-medium text-[#64748B] dark:text-slate-400">Total Spent</p>
          <p className="mt-1 text-lg font-bold tabular-nums text-[#111827] sm:text-xl dark:text-white">
            {formatCurrency(monthlySummary.totalSpentMinor, currencySymbol)}
          </p>
          <p className="mt-1 text-[11px] text-[#64748B] dark:text-slate-400">
            {spendingDiffMinor === 0
              ? `Same as ${formatMonthShort(prevMonthKey)}`
              : spendingDiffMinor > 0
                ? `+${formatCurrency(spendingDiffMinor, currencySymbol)} vs ${formatMonthShort(prevMonthKey)}`
                : `-${formatCurrency(Math.abs(spendingDiffMinor), currencySymbol)} vs ${formatMonthShort(prevMonthKey)}`}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4 dark:border-[#1E293B] dark:bg-[#111827]">
          <p className="text-xs font-medium text-[#64748B] dark:text-slate-400">Avg. Daily Spend</p>
          <p className="mt-1 text-lg font-bold tabular-nums text-[#111827] sm:text-xl dark:text-white">
            {formatCurrency(monthlySummary.averageDailySpendingMinor, currencySymbol)}
          </p>
          <p className="mt-1 text-[11px] text-[#64748B] dark:text-slate-400">
            {monthlySummary.transactionCount} expenses recorded
          </p>
        </div>

        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4 dark:border-[#1E293B] dark:bg-[#111827]">
          <p className="text-xs font-medium text-[#64748B] dark:text-slate-400">Top Category</p>
          <p className="mt-1 truncate text-lg font-bold text-[#2563EB] sm:text-xl">
            {monthlySummary.highestSpendingCategory?.category.name || '—'}
          </p>
          <p className="mt-1 text-[11px] tabular-nums text-[#64748B] dark:text-slate-400">
            {monthlySummary.highestSpendingCategory
              ? formatCurrency(monthlySummary.highestSpendingCategory.spentMinor, currencySymbol)
              : 'No spending yet'}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4 dark:border-[#1E293B] dark:bg-[#111827]">
          <p className="text-xs font-medium text-[#64748B] dark:text-slate-400">Remaining</p>
          <p
            className={`mt-1 text-lg font-bold tabular-nums sm:text-xl ${
              monthlySummary.remainingBudgetMinor < 0
                ? 'text-[#EF6461]'
                : 'text-[#059669] dark:text-[#34D399]'
            }`}
          >
            {formatCurrency(monthlySummary.remainingBudgetMinor, currencySymbol)}
          </p>
          <p className="mt-1 text-[11px] tabular-nums text-[#64748B] dark:text-slate-400">
            of {formatCurrency(monthlySummary.budgetMinor, currencySymbol)} budget
          </p>
        </div>
      </div>

      {!hasAnyData ? (
        <div className="rounded-2xl border border-dashed border-[#E2E8F0] bg-white p-10 text-center dark:border-[#1E293B] dark:bg-[#111827]">
          <p className="text-base font-semibold text-[#111827] dark:text-white">
            No financial data for {formatMonthLabel(selectedMonth)}
          </p>
          <p className="mt-1 text-sm text-[#64748B] dark:text-slate-400">
            Charts will appear automatically once you set a budget or record expenses and income.
          </p>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* 1. Category Spending Breakdown */}
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 dark:border-[#1E293B] dark:bg-[#111827]">
            <h2 className="mb-4 text-base font-semibold text-[#111827] dark:text-white">
              Spending by Category
            </h2>
            {categoryBreakdown.length === 0 ? (
              <p className="py-12 text-center text-sm text-[#64748B]">
                No categorized spending this month.
              </p>
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryBreakdown}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={85}
                      paddingAngle={3}
                    >
                      {categoryBreakdown.map((_, idx) => (
                        <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value) => `${currencySymbol}${Number(value).toLocaleString()}`}
                    />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* 2. Budget vs Actual by Category */}
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 dark:border-[#1E293B] dark:bg-[#111827]">
            <h2 className="mb-4 text-base font-semibold text-[#111827] dark:text-white">
              Category Budget vs Actual
            </h2>
            {categoryBudgetVsActual.length === 0 ? (
              <p className="py-12 text-center text-sm text-[#64748B]">
                Create categories to compare budget vs actual spending.
              </p>
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={categoryBudgetVsActual}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip
                      formatter={(value) => `${currencySymbol}${Number(value).toLocaleString()}`}
                    />
                    <Legend />
                    <Bar dataKey="Budget" fill="#94A3B8" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Spent" fill="#2563EB" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* 3. 6-Month Spending & Budget Trend */}
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 dark:border-[#1E293B] dark:bg-[#111827]">
            <h2 className="mb-4 text-base font-semibold text-[#111827] dark:text-white">
              6-Month Spending Trend
            </h2>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trendData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip
                    formatter={(value) => `${currencySymbol}${Number(value).toLocaleString()}`}
                  />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="Budget"
                    stroke="#64748B"
                    strokeWidth={2}
                    strokeDasharray="4 4"
                  />
                  <Line type="monotone" dataKey="Spent" stroke="#2563EB" strokeWidth={2.5} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* 4. Income vs Expenses (6 Months) */}
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 dark:border-[#1E293B] dark:bg-[#111827]">
            <h2 className="mb-4 text-base font-semibold text-[#111827] dark:text-white">
              Income vs Expenses (6 Months)
            </h2>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={trendData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip
                    formatter={(value) => `${currencySymbol}${Number(value).toLocaleString()}`}
                  />
                  <Legend />
                  <Bar dataKey="Income" fill="#34D399" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Spent" fill="#EF6461" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
