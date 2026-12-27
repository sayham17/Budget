import React, { useEffect, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { minorToInputString, parseToMinorUnits } from '../../lib/currency';
import { getTodayDateString } from '../../lib/date';
import type { Income } from '../../types/finance';
import { Modal } from '../ui/Modal';

export function AddIncomeModal({
  isOpen,
  onClose,
  editingIncome,
}: {
  isOpen: boolean;
  onClose: () => void;
  editingIncome?: Income | null;
}) {
  const { currencySymbol, timezone, addIncome, editIncome } = useApp();

  const [amount, setAmount] = useState('');
  const [source, setSource] = useState('Salary');
  const [incomeDate, setIncomeDate] = useState(() => getTodayDateString(timezone));
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    if (editingIncome) {
      setAmount(minorToInputString(editingIncome.amountMinor));
      setSource(editingIncome.source || 'Income');
      setIncomeDate(editingIncome.incomeDate);
      setDescription(editingIncome.description ?? '');
    } else {
      setAmount('');
      setSource('Salary');
      setIncomeDate(getTodayDateString(timezone));
      setDescription('');
    }
  }, [isOpen, editingIncome, timezone]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);

    const amountMinor = parseToMinorUnits(amount);
    if (!Number.isFinite(amountMinor) || amountMinor <= 0) {
      setError('Please enter a valid positive income amount.');
      return;
    }
    if (!source.trim()) {
      setError('Please enter an income source.');
      return;
    }

    setSubmitting(true);
    try {
      if (editingIncome) {
        await editIncome(editingIncome.id, {
          amountMinor,
          source,
          incomeDate,
          description,
        });
      } else {
        await addIncome({
          amountMinor,
          source,
          incomeDate,
          description,
        });
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save income.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={editingIncome ? 'Edit Income' : 'Add Income'}
      subtitle="Track money you receive separately from your spending budget"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-xl border border-[#EF6461]/30 bg-[#EF6461]/10 px-3.5 py-2.5 text-sm text-[#b91c1c] dark:text-[#fca5a5]">
            {error}
          </div>
        )}

        <div>
          <label
            htmlFor="income-amount"
            className="mb-1.5 block text-sm font-medium text-[#111827] dark:text-slate-200"
          >
            Amount ({currencySymbol})
          </label>
          <input
            id="income-amount"
            type="text"
            inputMode="decimal"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="e.g. 15000"
            className="w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-base font-semibold tabular-nums text-[#111827] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 dark:border-[#1E293B] dark:bg-[#1E293B] dark:text-white"
            autoFocus
            required
          />
        </div>

        <div>
          <label
            htmlFor="income-source"
            className="mb-1.5 block text-sm font-medium text-[#111827] dark:text-slate-200"
          >
            Source
          </label>
          <input
            id="income-source"
            type="text"
            value={source}
            onChange={(e) => setSource(e.target.value)}
            placeholder="e.g. Salary, Freelance, Allowance, Business"
            className="w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-sm text-[#111827] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 dark:border-[#1E293B] dark:bg-[#1E293B] dark:text-white"
            required
          />
        </div>

        <div>
          <label
            htmlFor="income-date"
            className="mb-1.5 block text-sm font-medium text-[#111827] dark:text-slate-200"
          >
            Date
          </label>
          <input
            id="income-date"
            type="date"
            value={incomeDate}
            onChange={(e) => setIncomeDate(e.target.value)}
            className="w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-sm text-[#111827] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 dark:border-[#1E293B] dark:bg-[#1E293B] dark:text-white"
            required
          />
        </div>

        <div>
          <label
            htmlFor="income-desc"
            className="mb-1.5 block text-sm font-medium text-[#111827] dark:text-slate-200"
          >
            Note <span className="font-normal text-[#64748B]">(optional)</span>
          </label>
          <input
            id="income-desc"
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="e.g. December monthly salary"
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
            {submitting ? 'Saving...' : editingIncome ? 'Update Income' : 'Save Income'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
