import React, { useState } from 'react';
import {
  AlertTriangle,
  Archive,
  ArchiveRestore,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { CATEGORY_ICON_OPTIONS, CategoryIcon } from '../components/ui/CategoryIcon';
import { Modal } from '../components/ui/Modal';
import { ProgressBar } from '../components/ui/ProgressBar';
import { useApp } from '../context/AppContext';
import { formatCurrency, minorToInputString, parseToMinorUnits } from '../lib/currency';
import { formatMonthLabel } from '../lib/date';
import type { Category } from '../types/finance';

export function CategoriesPage() {
  const {
    selectedMonth,
    categories,
    expenses,
    monthlySummary,
    currencySymbol,
    addCategory,
    editCategory,
    removeCategory,
  } = useApp();

  const [formOpen, setFormOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<Category | null>(null);
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('Utensils');
  const [budget, setBudget] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [showArchived, setShowArchived] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);
  const [reassignToId, setReassignToId] = useState<string>('none');
  const [deleting, setDeleting] = useState(false);

  const activeCategories = categories.filter((c) => !c.isArchived);
  const archivedCategories = categories.filter((c) => c.isArchived);

  const openCreate = () => {
    setEditingCat(null);
    setName('');
    setIcon('Utensils');
    setBudget('');
    setFormError(null);
    setFormOpen(true);
  };

  const openEdit = (cat: Category) => {
    setEditingCat(cat);
    setName(cat.name);
    setIcon(cat.icon);
    setBudget(minorToInputString(cat.budgetMinor));
    setFormError(null);
    setFormOpen(true);
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setFormError(null);

    if (!name.trim()) {
      setFormError('Please enter a category name.');
      return;
    }

    const budgetMinor = parseToMinorUnits(budget || '0');
    if (!Number.isFinite(budgetMinor) || budgetMinor < 0) {
      setFormError('Please enter a valid non-negative budget allocation.');
      return;
    }

    setSubmitting(true);
    try {
      if (editingCat) {
        await editCategory(editingCat.id, { name, icon, budgetMinor });
      } else {
        await addCategory({ name, icon, budgetMinor });
      }
      setFormOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to save category.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteCategory = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await removeCategory(
        deleteTarget.id,
        reassignToId === 'none' ? null : reassignToId
      );
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const affectedExpenseCount = deleteTarget
    ? expenses.filter((e) => e.categoryId === deleteTarget.id).length
    : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#111827] sm:text-2xl dark:text-white">
            Spending Categories
          </h1>
          <p className="text-sm text-[#64748B] dark:text-slate-400">
            Create your own categories and manually allocate your {formatMonthLabel(selectedMonth)}{' '}
            budget
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1d4ed8]"
        >
          <Plus className="h-4 w-4" />
          New Category
        </button>
      </div>

      {/* Allocation Summary Banner */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4 dark:border-[#1E293B] dark:bg-[#111827]">
          <p className="text-xs font-medium text-[#64748B] dark:text-slate-400">Monthly Budget</p>
          <p className="mt-1 text-xl font-bold tabular-nums text-[#111827] dark:text-white">
            {formatCurrency(monthlySummary.budgetMinor, currencySymbol)}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4 dark:border-[#1E293B] dark:bg-[#111827]">
          <p className="text-xs font-medium text-[#64748B] dark:text-slate-400">
            Allocated to Categories
          </p>
          <p className="mt-1 text-xl font-bold tabular-nums text-[#2563EB]">
            {formatCurrency(monthlySummary.totalAllocatedMinor, currencySymbol)}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4 dark:border-[#1E293B] dark:bg-[#111827]">
          <p className="text-xs font-medium text-[#64748B] dark:text-slate-400">
            Unallocated Budget
          </p>
          <p
            className={`mt-1 text-xl font-bold tabular-nums ${
              monthlySummary.unallocatedBudgetMinor < 0
                ? 'text-[#EF6461]'
                : 'text-[#059669] dark:text-[#34D399]'
            }`}
          >
            {formatCurrency(monthlySummary.unallocatedBudgetMinor, currencySymbol)}
          </p>
        </div>
      </div>

      {monthlySummary.isOverAllocated && (
        <div className="flex items-start gap-3 rounded-xl border border-[#F59E0B]/40 bg-[#F59E0B]/10 px-4 py-3 text-sm text-[#92400e] dark:text-[#fcd34d]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#F59E0B]" />
          <p>
            Your category allocations exceed your monthly budget by{' '}
            <strong>{formatCurrency(monthlySummary.overAllocatedMinor, currencySymbol)}</strong>.
            You can adjust any category or increase your monthly budget.
          </p>
        </div>
      )}

      {/* Active Categories Grid */}
      {monthlySummary.categories.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#E2E8F0] bg-white p-10 text-center dark:border-[#1E293B] dark:bg-[#111827]">
          <p className="text-base font-semibold text-[#111827] dark:text-white">
            You have no categories yet
          </p>
          <p className="mx-auto mt-1 max-w-md text-sm text-[#64748B] dark:text-slate-400">
            MyBudget never creates categories automatically. Add your own categories like Food,
            Tea &amp; Snacks, Study, or Transport and set how much you want to spend in each.
          </p>
          <button
            type="button"
            onClick={openCreate}
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1d4ed8]"
          >
            <Plus className="h-4 w-4" />
            Create Your First Category
          </button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {monthlySummary.categories.map((cs) => {
            const isOver = cs.remainingMinor < 0;
            return (
              <div
                key={cs.category.id}
                className="flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-5 dark:border-[#1E293B] dark:bg-[#111827]"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F1F5F9] text-[#111827] dark:bg-[#1E293B] dark:text-white">
                        <CategoryIcon name={cs.category.icon} className="h-5 w-5" />
                      </div>
                      <div>
                        <h3 className="text-base font-semibold text-[#111827] dark:text-white">
                          {cs.category.name}
                        </h3>
                        <p className="text-xs text-[#64748B] dark:text-slate-400">
                          {cs.transactionCount} transactions this month
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(cs.category)}
                        className="rounded-lg p-1.5 text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#2563EB] dark:hover:bg-[#1E293B]"
                        aria-label={`Edit ${cs.category.name}`}
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => editCategory(cs.category.id, { isArchived: true })}
                        className="rounded-lg p-1.5 text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#F59E0B] dark:hover:bg-[#1E293B]"
                        title="Archive category"
                        aria-label={`Archive ${cs.category.name}`}
                      >
                        <Archive className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDeleteTarget(cs.category);
                          setReassignToId('none');
                        }}
                        className="rounded-lg p-1.5 text-[#64748B] hover:bg-[#EF6461]/10 hover:text-[#EF6461]"
                        aria-label={`Delete ${cs.category.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-4 space-y-2">
                    <div className="flex items-baseline justify-between text-sm">
                      <span className="text-[#64748B] dark:text-slate-400">
                        Spent{' '}
                        <strong className="text-[#111827] tabular-nums dark:text-white">
                          {formatCurrency(cs.spentMinor, currencySymbol)}
                        </strong>{' '}
                        of{' '}
                        <span className="tabular-nums">
                          {formatCurrency(cs.allocatedMinor, currencySymbol)}
                        </span>
                      </span>
                      <span
                        className={`font-semibold tabular-nums ${
                          isOver
                            ? 'text-[#EF6461]'
                            : 'text-[#059669] dark:text-[#34D399]'
                        }`}
                      >
                        {formatCurrency(cs.remainingMinor, currencySymbol)} left
                      </span>
                    </div>
                    <ProgressBar percentage={cs.usagePercentage} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Archived Categories Toggle */}
      {archivedCategories.length > 0 && (
        <div className="space-y-3">
          <button
            type="button"
            onClick={() => setShowArchived((s) => !s)}
            className="text-xs font-semibold text-[#64748B] hover:text-[#111827] dark:text-slate-400 dark:hover:text-white"
          >
            {showArchived ? 'Hide' : 'Show'} Archived Categories ({archivedCategories.length})
          </button>

          {showArchived && (
            <div className="grid gap-3 sm:grid-cols-2">
              {archivedCategories.map((cat) => (
                <div
                  key={cat.id}
                  className="flex items-center justify-between rounded-xl border border-[#E2E8F0] bg-white/70 p-4 dark:border-[#1E293B] dark:bg-[#111827]/70"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#F1F5F9] text-[#64748B] dark:bg-[#1E293B]">
                      <CategoryIcon name={cat.icon} className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-[#111827] dark:text-white">
                        {cat.name}
                      </p>
                      <p className="text-xs text-[#64748B]">Archived</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => editCategory(cat.id, { isArchived: false })}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] px-2.5 py-1.5 text-xs font-medium text-[#111827] hover:bg-[#F8FAFC] dark:border-[#1E293B] dark:text-white"
                  >
                    <ArchiveRestore className="h-3.5 w-3.5" />
                    Restore
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Create / Edit Category Modal */}
      <Modal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingCat ? 'Edit Category' : 'Create Category'}
        subtitle="Set a category name, icon, and manual budget allocation"
      >
        <form onSubmit={handleSaveCategory} className="space-y-4">
          {formError && (
            <div className="rounded-xl border border-[#EF6461]/30 bg-[#EF6461]/10 px-3.5 py-2.5 text-sm text-[#b91c1c]">
              {formError}
            </div>
          )}

          <div>
            <label
              htmlFor="cat-name"
              className="mb-1.5 block text-sm font-medium text-[#111827] dark:text-slate-200"
            >
              Category Name
            </label>
            <input
              id="cat-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Food & Eating, Tea & Snacks, Study"
              className="w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-sm text-[#111827] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 dark:border-[#1E293B] dark:bg-[#1E293B] dark:text-white"
              autoFocus
              required
            />
          </div>

          <div>
            <label
              htmlFor="cat-budget"
              className="mb-1.5 block text-sm font-medium text-[#111827] dark:text-slate-200"
            >
              Allocated Budget ({currencySymbol})
            </label>
            <input
              id="cat-budget"
              type="text"
              inputMode="decimal"
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              placeholder="e.g. 2000"
              className="w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-base font-semibold tabular-nums text-[#111827] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 dark:border-[#1E293B] dark:bg-[#1E293B] dark:text-white"
              required
            />
          </div>

          <div>
            <span className="mb-2 block text-sm font-medium text-[#111827] dark:text-slate-200">
              Choose Icon
            </span>
            <div className="grid grid-cols-6 gap-2">
              {CATEGORY_ICON_OPTIONS.map((iconName) => {
                const selected = icon === iconName;
                return (
                  <button
                    key={iconName}
                    type="button"
                    onClick={() => setIcon(iconName)}
                    className={`flex h-10 items-center justify-center rounded-xl border transition-colors ${
                      selected
                        ? 'border-[#2563EB] bg-[#2563EB]/10 text-[#2563EB]'
                        : 'border-[#E2E8F0] text-[#64748B] hover:bg-[#F8FAFC] dark:border-[#1E293B] dark:text-slate-400 dark:hover:bg-[#1E293B]'
                    }`}
                    aria-label={iconName}
                  >
                    <CategoryIcon name={iconName} className="h-4.5 w-4.5" />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="rounded-xl border border-[#E2E8F0] px-4 py-2 text-sm font-medium text-[#111827] dark:border-[#1E293B] dark:text-slate-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-[#2563EB] px-5 py-2 text-sm font-semibold text-white hover:bg-[#1d4ed8] disabled:opacity-60"
            >
              {submitting ? 'Saving...' : editingCat ? 'Update Category' : 'Create Category'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Category Modal with Historical Transaction Integrity */}
      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Category"
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-sm text-[#64748B] dark:text-slate-300">
            Are you sure you want to delete{' '}
            <strong className="text-[#111827] dark:text-white">{deleteTarget?.name}</strong>?
          </p>

          {affectedExpenseCount > 0 && (
            <div className="space-y-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 dark:border-[#1E293B] dark:bg-[#1E293B]">
              <p className="text-xs font-medium text-[#111827] dark:text-white">
                This category has {affectedExpenseCount} existing expense(s). Choose how to handle
                them:
              </p>
              <select
                value={reassignToId}
                onChange={(e) => setReassignToId(e.target.value)}
                className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-xs text-[#111827] dark:border-[#1E293B] dark:bg-[#111827] dark:text-white"
              >
                <option value="none">
                  Keep transactions as Uncategorized (preserves history)
                </option>
                {activeCategories
                  .filter((c) => c.id !== deleteTarget?.id)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      Reassign transactions to &ldquo;{c.name}&rdquo;
                    </option>
                  ))}
              </select>
            </div>
          )}

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setDeleteTarget(null)}
              disabled={deleting}
              className="rounded-xl border border-[#E2E8F0] px-4 py-2 text-sm font-medium text-[#111827] dark:border-[#1E293B] dark:text-slate-200"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleDeleteCategory}
              disabled={deleting}
              className="rounded-xl bg-[#EF6461] px-4 py-2 text-sm font-semibold text-white hover:bg-[#dc5350] disabled:opacity-60"
            >
              {deleting ? 'Deleting...' : 'Delete Permanently'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
