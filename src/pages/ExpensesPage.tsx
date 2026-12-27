import { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Pencil,
  Plus,
  Search,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { AddExpenseModal } from '../components/modals/AddExpenseModal';
import { AddIncomeModal } from '../components/modals/AddIncomeModal';
import { CategoryIcon } from '../components/ui/CategoryIcon';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { useApp } from '../context/AppContext';
import { formatCurrency } from '../lib/currency';
import { formatDisplayDate, formatMonthLabel } from '../lib/date';
import type { Expense, Income } from '../types/finance';

type TxFilterType = 'all' | 'expense' | 'income';
type SortOption = 'date-desc' | 'date-asc' | 'amount-desc' | 'amount-asc';

export function ExpensesPage() {
  const {
    selectedMonth,
    expenses,
    income,
    categories,
    currencySymbol,
    removeExpense,
    removeIncome,
  } = useApp();

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<TxFilterType>('all');
  const [scopeMonth, setScopeMonth] = useState<'selected' | 'all'>('selected');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('date-desc');

  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [incomeModalOpen, setIncomeModalOpen] = useState(false);
  const [editingIncome, setEditingIncome] = useState<Income | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<{
    type: 'expense' | 'income';
    id: string;
    label: string;
  } | null>(null);
  const [deleting, setDeleting] = useState(false);

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories]
  );

  const combined = useMemo(() => {
    const expItems = expenses.map((e) => {
      const cat = e.categoryId ? categoryMap.get(e.categoryId) : undefined;
      return {
        kind: 'expense' as const,
        id: e.id,
        date: e.expenseDate,
        monthKey: e.monthKey,
        categoryId: e.categoryId,
        categoryName: cat?.name || e.categoryNameSnapshot || 'Uncategorized',
        icon: cat?.icon || 'Tag',
        title: e.description || cat?.name || e.categoryNameSnapshot || 'Expense',
        amountMinor: e.amountMinor,
        createdAt: e.createdAt,
        rawExpense: e,
      };
    });

    const incItems = income.map((i) => ({
      kind: 'income' as const,
      id: i.id,
      date: i.incomeDate,
      monthKey: i.monthKey,
      categoryId: null,
      categoryName: i.source,
      icon: 'TrendingUp',
      title: i.description || i.source,
      amountMinor: i.amountMinor,
      createdAt: i.createdAt,
      rawIncome: i,
    }));

    return [...expItems, ...incItems].filter((item) => {
      if (typeFilter !== 'all' && item.kind !== typeFilter) return false;
      if (scopeMonth === 'selected' && item.monthKey !== selectedMonth) return false;
      if (categoryFilter !== 'all') {
        if (item.kind !== 'expense' || item.categoryId !== categoryFilter) return false;
      }
      if (dateFrom && item.date < dateFrom) return false;
      if (dateTo && item.date > dateTo) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const matchTitle = item.title.toLowerCase().includes(q);
        const matchCat = item.categoryName.toLowerCase().includes(q);
        if (!matchTitle && !matchCat) return false;
      }
      return true;
    }).sort((a, b) => {
      if (sortBy === 'date-desc') {
        return b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt);
      }
      if (sortBy === 'date-asc') {
        return a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt);
      }
      if (sortBy === 'amount-desc') return b.amountMinor - a.amountMinor;
      return a.amountMinor - b.amountMinor;
    });
  }, [
    expenses,
    income,
    categoryMap,
    typeFilter,
    scopeMonth,
    selectedMonth,
    categoryFilter,
    dateFrom,
    dateTo,
    search,
    sortBy,
  ]);

  const filteredExpenseTotal = useMemo(
    () =>
      combined
        .filter((i) => i.kind === 'expense')
        .reduce((s, i) => s + i.amountMinor, 0),
    [combined]
  );

  const filteredIncomeTotal = useMemo(
    () =>
      combined
        .filter((i) => i.kind === 'income')
        .reduce((s, i) => s + i.amountMinor, 0),
    [combined]
  );

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      if (deleteTarget.type === 'expense') {
        await removeExpense(deleteTarget.id);
      } else {
        await removeIncome(deleteTarget.id);
      }
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#111827] sm:text-2xl dark:text-white">
            Expenses &amp; Transactions
          </h1>
          <p className="text-sm text-[#64748B] dark:text-slate-400">
            Search, filter, edit, and manage all your expenses and income
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setEditingIncome(null);
              setIncomeModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2 text-sm font-semibold text-[#111827] hover:bg-[#F8FAFC] dark:border-[#1E293B] dark:bg-[#111827] dark:text-white dark:hover:bg-[#1E293B]"
          >
            <Plus className="h-4 w-4 text-[#34D399]" />
            Add Income
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingExpense(null);
              setExpenseModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1d4ed8]"
          >
            <Plus className="h-4 w-4" />
            Add Expense
          </button>
        </div>
      </div>

      {/* Filters Card */}
      <div className="space-y-3 rounded-2xl border border-[#E2E8F0] bg-white p-4 dark:border-[#1E293B] dark:bg-[#111827]">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {/* Search */}
          <div className="relative sm:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search note, category, or source..."
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] py-2 pl-9 pr-3 text-sm text-[#111827] placeholder:text-[#94A3B8] focus:border-[#2563EB] focus:bg-white focus:outline-none dark:border-[#1E293B] dark:bg-[#1E293B] dark:text-white"
            />
          </div>

          {/* Type Filter */}
          <select
            aria-label="Filter by transaction type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as TxFilterType)}
            className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#111827] focus:border-[#2563EB] focus:outline-none dark:border-[#1E293B] dark:bg-[#1E293B] dark:text-white"
          >
            <option value="all">All Types</option>
            <option value="expense">Expenses Only</option>
            <option value="income">Income Only</option>
          </select>

          {/* Month Scope */}
          <select
            aria-label="Filter by month scope"
            value={scopeMonth}
            onChange={(e) => setScopeMonth(e.target.value as 'selected' | 'all')}
            className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#111827] focus:border-[#2563EB] focus:outline-none dark:border-[#1E293B] dark:bg-[#1E293B] dark:text-white"
          >
            <option value="selected">{formatMonthLabel(selectedMonth)}</option>
            <option value="all">All Months</option>
          </select>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#111827] focus:border-[#2563EB] focus:outline-none dark:border-[#1E293B] dark:bg-[#1E293B] dark:text-white"
          >
            <option value="all">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
                {c.isArchived ? ' (Archived)' : ''}
              </option>
            ))}
          </select>

          <input
            type="date"
            aria-label="From date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="w-full min-w-0 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#111827] focus:border-[#2563EB] focus:outline-none dark:border-[#1E293B] dark:bg-[#1E293B] dark:text-white"
          />

          <input
            type="date"
            aria-label="To date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="w-full min-w-0 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#111827] focus:border-[#2563EB] focus:outline-none dark:border-[#1E293B] dark:bg-[#1E293B] dark:text-white"
          />

          <select
            aria-label="Sort transactions"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            className="w-full min-w-0 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#111827] focus:border-[#2563EB] focus:outline-none dark:border-[#1E293B] dark:bg-[#1E293B] dark:text-white"
          >
            <option value="date-desc">Newest First</option>
            <option value="date-asc">Oldest First</option>
            <option value="amount-desc">Highest Amount</option>
            <option value="amount-asc">Lowest Amount</option>
          </select>
        </div>

        {/* Summary Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] pt-3 text-xs text-[#64748B] dark:border-[#1E293B] dark:text-slate-400">
          <span>
            Showing <strong className="text-[#111827] dark:text-white">{combined.length}</strong>{' '}
            transactions
          </span>
          <div className="flex flex-wrap gap-4 tabular-nums">
            <span>
              Expenses:{' '}
              <strong className="text-[#111827] dark:text-white">
                {formatCurrency(filteredExpenseTotal, currencySymbol)}
              </strong>
            </span>
            <span>
              Income:{' '}
              <strong className="text-[#059669] dark:text-[#34D399]">
                {formatCurrency(filteredIncomeTotal, currencySymbol)}
              </strong>
            </span>
          </div>
        </div>
      </div>

      {/* Transaction List */}
      <div className="rounded-2xl border border-[#E2E8F0] bg-white dark:border-[#1E293B] dark:bg-[#111827]">
        {combined.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-semibold text-[#111827] dark:text-white">
              No matching transactions found
            </p>
            <p className="mt-1 text-xs text-[#64748B] dark:text-slate-400">
              Try changing your filters or add a new expense or income record.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B]">
            {combined.map((item) => (
              <div
                key={`${item.kind}-${item.id}`}
                className="flex items-center justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-[#F8FAFC] sm:px-5 dark:hover:bg-[#1E293B]/50"
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                      item.kind === 'income'
                        ? 'bg-[#D1FAE5] text-[#059669]'
                        : 'bg-[#F1F5F9] text-[#111827] dark:bg-[#1E293B] dark:text-slate-200'
                    }`}
                  >
                    {item.kind === 'income' ? (
                      <TrendingUp className="h-4.5 w-4.5" />
                    ) : (
                      <CategoryIcon name={item.icon} className="h-4.5 w-4.5" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-[#111827] dark:text-white">
                      {item.title}
                    </p>
                    <p className="truncate text-xs text-[#64748B] dark:text-slate-400">
                      {item.kind === 'income' ? `Income • ${item.categoryName}` : item.categoryName}{' '}
                      • {formatDisplayDate(item.date)}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2 sm:gap-3">
                  <div className="whitespace-nowrap text-right">
                    {item.kind === 'income' ? (
                      <span className="text-sm font-bold tabular-nums text-[#059669] dark:text-[#34D399]">
                        +{formatCurrency(item.amountMinor, currencySymbol)}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-0.5 text-sm font-bold tabular-nums text-[#111827] dark:text-white">
                        <ArrowUpRight className="h-3.5 w-3.5 text-[#EF6461]" />
                        {formatCurrency(item.amountMinor, currencySymbol)}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        if (item.kind === 'expense' && 'rawExpense' in item) {
                          setEditingExpense(item.rawExpense);
                          setExpenseModalOpen(true);
                        } else if (item.kind === 'income' && 'rawIncome' in item) {
                          setEditingIncome(item.rawIncome);
                          setIncomeModalOpen(true);
                        }
                      }}
                      className="rounded-lg p-1.5 text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#2563EB] dark:hover:bg-[#1E293B]"
                      aria-label={`Edit ${item.title}`}
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setDeleteTarget({
                          type: item.kind,
                          id: item.id,
                          label: item.title,
                        })
                      }
                      className="rounded-lg p-1.5 text-[#64748B] hover:bg-[#EF6461]/10 hover:text-[#EF6461]"
                      aria-label={`Delete ${item.title}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <AddExpenseModal
        isOpen={expenseModalOpen}
        onClose={() => {
          setExpenseModalOpen(false);
          setEditingExpense(null);
        }}
        editingExpense={editingExpense}
      />

      <AddIncomeModal
        isOpen={incomeModalOpen}
        onClose={() => {
          setIncomeModalOpen(false);
          setEditingIncome(null);
        }}
        editingIncome={editingIncome}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title={deleteTarget?.type === 'income' ? 'Delete Income?' : 'Delete Expense?'}
        message={`Are you sure you want to delete "${deleteTarget?.label}"? This will update all your monthly totals.`}
        confirmLabel="Delete"
        loading={deleting}
      />
    </div>
  );
}
