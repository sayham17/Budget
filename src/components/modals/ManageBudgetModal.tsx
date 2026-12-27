import React, { useEffect, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { formatCurrency, minorToInputString, parseToMinorUnits } from '../../lib/currency';
import { formatMonthLabel } from '../../lib/date';
import { Modal } from '../ui/Modal';

export function ManageBudgetModal({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  const {
    selectedMonth,
    monthlyBudgets,
    monthlySummary,
    currencySymbol,
    saveMonthlyBudget,
  } = useApp();

  const [targetMonth, setTargetMonth] = useState(selectedMonth);
  const [amount, setAmount] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setTargetMonth(selectedMonth);
  }, [isOpen, selectedMonth]);

  useEffect(() => {
    if (!isOpen) return;
    const existing = monthlyBudgets.find((b) => b.monthKey === targetMonth);
    setAmount(existing ? minorToInputString(existing.amountMinor) : '');
    setNotes(existing?.notes ?? '');
    setError(null);
  }, [isOpen, targetMonth, monthlyBudgets]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);

    const amountMinor = parseToMinorUnits(amount || '0');
    if (!Number.isFinite(amountMinor) || amountMinor < 0) {
      setError('Please enter a valid non-negative budget amount.');
      return;
    }

    setSubmitting(true);
    try {
      await saveMonthlyBudget(targetMonth, amountMinor, notes);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save monthly budget.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Manage Monthly Budget"
      subtitle="Set or adjust your spending limit for any month"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-xl border border-[#EF6461]/30 bg-[#EF6461]/10 px-3.5 py-2.5 text-sm text-[#b91c1c] dark:text-[#fca5a5]">
            {error}
          </div>
        )}

        <div>
          <label
            htmlFor="budget-month"
            className="mb-1.5 block text-sm font-medium text-[#111827] dark:text-slate-200"
          >
            Month
          </label>
          <input
            id="budget-month"
            type="month"
            value={targetMonth}
            onChange={(e) => setTargetMonth(e.target.value)}
            className="w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-sm text-[#111827] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 dark:border-[#1E293B] dark:bg-[#1E293B] dark:text-white"
            required
          />
          <p className="mt-1 text-xs text-[#64748B]">
            Editing budget for <span className="font-medium">{formatMonthLabel(targetMonth)}</span>.
            Changing a budget never alters past transactions.
          </p>
        </div>

        <div>
          <label
            htmlFor="budget-amount"
            className="mb-1.5 block text-sm font-medium text-[#111827] dark:text-slate-200"
          >
            Monthly Budget ({currencySymbol})
          </label>
          <input
            id="budget-amount"
            type="text"
            inputMode="decimal"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="e.g. 5000"
            className="w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-base font-semibold tabular-nums text-[#111827] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 dark:border-[#1E293B] dark:bg-[#1E293B] dark:text-white"
            autoFocus
            required
          />
        </div>

        {targetMonth === selectedMonth && monthlySummary.totalAllocatedMinor > 0 && (
          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs text-[#64748B] dark:border-[#1E293B] dark:bg-[#1E293B] dark:text-slate-300">
            Total allocated to categories:{' '}
            <span className="font-semibold text-[#111827] dark:text-white">
              {formatCurrency(monthlySummary.totalAllocatedMinor, currencySymbol)}
            </span>
            . Category budgets are managed manually in Categories.
          </div>
        )}

        <div>
          <label
            htmlFor="budget-notes"
            className="mb-1.5 block text-sm font-medium text-[#111827] dark:text-slate-200"
          >
            Notes <span className="font-normal text-[#64748B]">(optional)</span>
          </label>
          <input
            id="budget-notes"
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g. Adjusted for Eid or exam month"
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
            {submitting ? 'Saving...' : 'Save Budget'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
