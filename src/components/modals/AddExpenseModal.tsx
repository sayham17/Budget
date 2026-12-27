import React, { useEffect, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { minorToInputString, parseToMinorUnits } from '../../lib/currency';
import { getTodayDateString } from '../../lib/date';
import type { Expense } from '../../types/finance';
import { Modal } from '../ui/Modal';

export function AddExpenseModal({
  isOpen,
  onClose,
  editingExpense,
}: {
  isOpen: boolean;
  onClose: () => void;
  editingExpense?: Expense | null;
}) {
  const {
    categories,
    currencySymbol,
    timezone,
    addExpense,
    editExpense,
    setActiveRoute,
  } = useApp();

  const activeCategories = categories.filter((c) => !c.isArchived);

  const [amount, setAmount] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [expenseDate, setExpenseDate] = useState(() => getTodayDateString(timezone));
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    if (editingExpense) {
      setAmount(minorToInputString(editingExpense.amountMinor));
      setCategoryId(editingExpense.categoryId ?? activeCategories[0]?.id ?? '');
      setExpenseDate(editingExpense.expenseDate);
      setDescription(editingExpense.description ?? '');
    } else {
      setAmount('');
      setCategoryId(activeCategories[0]?.id ?? '');
      setExpenseDate(getTodayDateString(timezone));
      setDescription('');
    }
  }, [isOpen, editingExpense, timezone]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);

    const amountMinor = parseToMinorUnits(amount);
    if (!Number.isFinite(amountMinor) || amountMinor <= 0) {
      setError('Please enter a valid positive amount.');
      return;
    }
    if (!categoryId) {
      setError('Please select a category.');
      return;
    }
    if (!expenseDate) {
      setError('Please select a date.');
      return;
    }

    setSubmitting(true);
    try {
      if (editingExpense) {
        await editExpense(editingExpense.id, {
          amountMinor,
          categoryId,
          expenseDate,
          description,
        });
      } else {
        await addExpense({
          amountMinor,
          categoryId,
          expenseDate,
          description,
        });
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save expense.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={editingExpense ? 'Edit Expense' : 'Add Expense'}
      subtitle="Record where your money went"
    >
      {activeCategories.length === 0 ? (
        <div className="space-y-4 py-2">
          <p className="text-sm text-[#64748B] dark:text-slate-300">
            You haven&apos;t created any spending categories yet. Create a category first so you can
            organize your expenses.
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#E2E8F0] px-4 py-2 text-sm font-medium text-[#111827] dark:border-[#1E293B] dark:text-slate-200"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                setActiveRoute('categories');
              }}
              className="rounded-xl bg-[#2563EB] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1d4ed8]"
            >
              Create Category
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-xl border border-[#EF6461]/30 bg-[#EF6461]/10 px-3.5 py-2.5 text-sm text-[#b91c1c] dark:text-[#fca5a5]">
              {error}
            </div>
          )}

          <div>
            <label
              htmlFor="expense-amount"
              className="mb-1.5 block text-sm font-medium text-[#111827] dark:text-slate-200"
            >
              Amount ({currencySymbol})
            </label>
            <input
              id="expense-amount"
              type="text"
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="e.g. 250 or 450.50"
              className="w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-base font-semibold tabular-nums text-[#111827] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 dark:border-[#1E293B] dark:bg-[#1E293B] dark:text-white"
              autoFocus
              required
            />
          </div>

          <div>
            <label
              htmlFor="expense-category"
              className="mb-1.5 block text-sm font-medium text-[#111827] dark:text-slate-200"
            >
              Category
            </label>
            <select
              id="expense-category"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-sm text-[#111827] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 dark:border-[#1E293B] dark:bg-[#1E293B] dark:text-white"
              required
            >
              {activeCategories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="expense-date"
              className="mb-1.5 block text-sm font-medium text-[#111827] dark:text-slate-200"
            >
              Date
            </label>
            <input
              id="expense-date"
              type="date"
              value={expenseDate}
              onChange={(e) => setExpenseDate(e.target.value)}
              className="w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-sm text-[#111827] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 dark:border-[#1E293B] dark:bg-[#1E293B] dark:text-white"
              required
            />
          </div>

          <div>
            <label
              htmlFor="expense-desc"
              className="mb-1.5 block text-sm font-medium text-[#111827] dark:text-slate-200"
            >
              Note <span className="font-normal text-[#64748B]">(optional)</span>
            </label>
            <input
              id="expense-desc"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. Lunch, Bus fare, Notebook"
              className="w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-sm text-[#111827] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 dark:border-[#1E293B] dark:bg-[#1E293B] dark:text-white"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-xl border border-[#E2E8F0] px-4 py-2 text-sm font-medium text-[#111827] hover:bg-[#F8FAFC] dark:border-[#1E293B] dark:text-slate-200 dark:hover:bg-[#1E293B]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-[#2563EB] px-5 py-2 text-sm font-semibold text-white hover:bg-[#1d4ed8] disabled:opacity-60"
            >
              {submitting ? 'Saving...' : editingExpense ? 'Update Expense' : 'Save Expense'}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}
