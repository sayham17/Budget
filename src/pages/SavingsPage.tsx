import React, { useState } from 'react';
import {
  Archive,
  ArrowDownLeft,
  ArrowUpRight,
  Calendar,
  Info,
  Pencil,
  PiggyBank,
  Plus,
  Trash2,
} from 'lucide-react';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { Modal } from '../components/ui/Modal';
import { ProgressBar } from '../components/ui/ProgressBar';
import { useApp } from '../context/AppContext';
import { calculateSavingsGoalProgress } from '../lib/calculations';
import { formatCurrency, minorToInputString, parseToMinorUnits } from '../lib/currency';
import { formatDisplayDate, getTodayDateString } from '../lib/date';
import type { ContributionType, SavingsGoal } from '../types/finance';

export function SavingsPage() {
  const {
    savingsGoals,
    savingsContributions,
    currencySymbol,
    timezone,
    addSavingsGoal,
    editSavingsGoal,
    removeSavingsGoal,
    addSavingsContribution,
    removeSavingsContribution,
  } = useApp();

  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<SavingsGoal | null>(null);
  const [goalName, setGoalName] = useState('');
  const [goalTarget, setGoalTarget] = useState('');
  const [goalDate, setGoalDate] = useState('');
  const [goalError, setGoalError] = useState<string | null>(null);
  const [savingGoal, setSavingGoal] = useState(false);

  const [contribGoal, setContribGoal] = useState<SavingsGoal | null>(null);
  const [contribType, setContribType] = useState<ContributionType>('deposit');
  const [contribAmount, setContribAmount] = useState('');
  const [contribDate, setContribDate] = useState(() => getTodayDateString(timezone));
  const [contribNote, setContribNote] = useState('');
  const [contribError, setContribError] = useState<string | null>(null);
  const [savingContrib, setSavingContrib] = useState(false);

  const [deleteGoalTarget, setDeleteGoalTarget] = useState<SavingsGoal | null>(null);
  const [deletingGoal, setDeletingGoal] = useState(false);

  const activeGoals = savingsGoals.filter((g) => !g.isArchived);
  const archivedGoals = savingsGoals.filter((g) => g.isArchived);

  const totalSavedMinor = activeGoals.reduce(
    (sum, g) => sum + calculateSavingsGoalProgress(g, savingsContributions).savedMinor,
    0
  );

  const openCreateGoal = () => {
    setEditingGoal(null);
    setGoalName('');
    setGoalTarget('');
    setGoalDate('');
    setGoalError(null);
    setGoalModalOpen(true);
  };

  const openEditGoal = (g: SavingsGoal) => {
    setEditingGoal(g);
    setGoalName(g.name);
    setGoalTarget(minorToInputString(g.targetMinor));
    setGoalDate(g.targetDate ?? '');
    setGoalError(null);
    setGoalModalOpen(true);
  };

  const handleSaveGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingGoal) return;
    setGoalError(null);

    if (!goalName.trim()) {
      setGoalError('Please enter a goal name.');
      return;
    }
    const targetMinor = parseToMinorUnits(goalTarget);
    if (!Number.isFinite(targetMinor) || targetMinor <= 0) {
      setGoalError('Please enter a positive target amount.');
      return;
    }

    setSavingGoal(true);
    try {
      if (editingGoal) {
        await editSavingsGoal(editingGoal.id, {
          name: goalName,
          targetMinor,
          targetDate: goalDate || null,
        });
      } else {
        await addSavingsGoal({
          name: goalName,
          targetMinor,
          targetDate: goalDate || null,
        });
      }
      setGoalModalOpen(false);
    } catch (err) {
      setGoalError(err instanceof Error ? err.message : 'Failed to save goal.');
    } finally {
      setSavingGoal(false);
    }
  };

  const openContribModal = (goal: SavingsGoal, type: ContributionType) => {
    setContribGoal(goal);
    setContribType(type);
    setContribAmount('');
    setContribDate(getTodayDateString(timezone));
    setContribNote('');
    setContribError(null);
  };

  const handleSaveContrib = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contribGoal || savingContrib) return;
    setContribError(null);

    const amountMinor = parseToMinorUnits(contribAmount);
    if (!Number.isFinite(amountMinor) || amountMinor <= 0) {
      setContribError('Please enter a positive amount.');
      return;
    }

    setSavingContrib(true);
    try {
      await addSavingsContribution({
        goalId: contribGoal.id,
        amountMinor,
        contributionType: contribType,
        contributionDate: contribDate,
        note: contribNote,
      });
      setContribGoal(null);
    } catch (err) {
      setContribError(err instanceof Error ? err.message : 'Failed to save contribution.');
    } finally {
      setSavingContrib(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#111827] sm:text-2xl dark:text-white">
            Savings Goals
          </h1>
          <p className="text-sm text-[#64748B] dark:text-slate-400">
            Set targets and track your progress toward what matters
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateGoal}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1d4ed8]"
        >
          <Plus className="h-4 w-4" />
          New Goal
        </button>
      </div>

      {/* Total Saved Summary Card */}
      <div className="rounded-2xl bg-[#111827] p-5 text-white sm:p-6 dark:border dark:border-[#1E293B]">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Total Saved Across Active Goals
            </p>
            <p className="mt-1 text-3xl font-bold tabular-nums text-[#34D399]">
              {formatCurrency(totalSavedMinor, currencySymbol)}
            </p>
          </div>
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#1E293B] text-[#34D399]">
            <PiggyBank className="h-6 w-6" />
          </div>
        </div>
        <div className="mt-4 flex items-start gap-2 rounded-xl bg-[#1E293B] p-3 text-xs text-slate-300">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#3B82F6]" />
          <p>
            Savings contributions are tracked separately from your monthly spending budget, and are
            deducted from your available cash balance in Money Check.
          </p>
        </div>
      </div>

      {/* Goals Grid */}
      {activeGoals.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#E2E8F0] bg-white p-10 text-center dark:border-[#1E293B] dark:bg-[#111827]">
          <p className="text-base font-semibold text-[#111827] dark:text-white">
            No savings goals yet
          </p>
          <p className="mx-auto mt-1 max-w-md text-sm text-[#64748B] dark:text-slate-400">
            Create a goal like &ldquo;Buy a laptop&rdquo; or &ldquo;Emergency fund&rdquo; and add
            contributions whenever you set money aside.
          </p>
          <button
            type="button"
            onClick={openCreateGoal}
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1d4ed8]"
          >
            <Plus className="h-4 w-4" />
            Create First Goal
          </button>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {activeGoals.map((goal) => {
            const progress = calculateSavingsGoalProgress(goal, savingsContributions);
            const goalContribs = savingsContributions
              .filter((c) => c.goalId === goal.id)
              .slice(0, 4);

            return (
              <div
                key={goal.id}
                className="flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-5 dark:border-[#1E293B] dark:bg-[#111827]"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-base font-semibold text-[#111827] dark:text-white">
                          {goal.name}
                        </h3>
                        {progress.isCompleted && (
                          <span className="rounded-full bg-[#D1FAE5] px-2 py-0.5 text-[11px] font-semibold text-[#059669]">
                            Completed
                          </span>
                        )}
                      </div>
                      {goal.targetDate && (
                        <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-[#64748B] dark:text-slate-400">
                          <Calendar className="h-3.5 w-3.5" />
                          Target: {formatDisplayDate(goal.targetDate)}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditGoal(goal)}
                        className="rounded-lg p-1.5 text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#2563EB] dark:hover:bg-[#1E293B]"
                        aria-label={`Edit ${goal.name}`}
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => editSavingsGoal(goal.id, { isArchived: true })}
                        className="rounded-lg p-1.5 text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#F59E0B] dark:hover:bg-[#1E293B]"
                        aria-label={`Archive ${goal.name}`}
                      >
                        <Archive className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteGoalTarget(goal)}
                        className="rounded-lg p-1.5 text-[#64748B] hover:bg-[#EF6461]/10 hover:text-[#EF6461]"
                        aria-label={`Delete ${goal.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {/* Numbers & Progress */}
                  <div className="mt-4 space-y-2">
                    <div className="flex items-baseline justify-between">
                      <span className="text-xl font-bold tabular-nums text-[#059669] dark:text-[#34D399]">
                        {formatCurrency(progress.savedMinor, currencySymbol)}
                      </span>
                      <span className="text-xs font-medium text-[#64748B] tabular-nums dark:text-slate-400">
                        of {formatCurrency(goal.targetMinor, currencySymbol)} ({progress.percentage}
                        %)
                      </span>
                    </div>
                    <ProgressBar percentage={progress.percentage} variant="savings" />
                    <p className="text-xs text-[#64748B] tabular-nums dark:text-slate-400">
                      {progress.remainingMinor > 0
                        ? `${formatCurrency(progress.remainingMinor, currencySymbol)} remaining to reach goal`
                        : 'Goal target reached!'}
                    </p>
                  </div>

                  {/* Action buttons */}
                  <div className="mt-4 flex gap-2">
                    <button
                      type="button"
                      onClick={() => openContribModal(goal, 'deposit')}
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#2563EB] px-3 py-2 text-xs font-semibold text-white hover:bg-[#1d4ed8]"
                    >
                      <ArrowDownLeft className="h-3.5 w-3.5" />
                      Add Contribution
                    </button>
                    <button
                      type="button"
                      onClick={() => openContribModal(goal, 'withdrawal')}
                      className="flex items-center justify-center gap-1.5 rounded-xl border border-[#E2E8F0] px-3 py-2 text-xs font-semibold text-[#111827] hover:bg-[#F8FAFC] dark:border-[#1E293B] dark:text-slate-200 dark:hover:bg-[#1E293B]"
                    >
                      <ArrowUpRight className="h-3.5 w-3.5" />
                      Withdraw
                    </button>
                  </div>

                  {/* Recent contributions */}
                  {goalContribs.length > 0 && (
                    <div className="mt-4 border-t border-[#E2E8F0] pt-3 dark:border-[#1E293B]">
                      <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                        Recent Activity
                      </p>
                      <div className="space-y-1.5">
                        {goalContribs.map((c) => (
                          <div
                            key={c.id}
                            className="flex items-center justify-between text-xs"
                          >
                            <span className="truncate text-[#64748B] dark:text-slate-400">
                              {c.note || (c.contributionType === 'withdrawal' ? 'Withdrawal' : 'Deposit')}{' '}
                              • {formatDisplayDate(c.contributionDate)}
                            </span>
                            <div className="flex items-center gap-2">
                              <span
                                className={`font-semibold tabular-nums ${
                                  c.contributionType === 'withdrawal'
                                    ? 'text-[#EF6461]'
                                    : 'text-[#059669] dark:text-[#34D399]'
                                }`}
                              >
                                {c.contributionType === 'withdrawal' ? '-' : '+'}
                                {formatCurrency(c.amountMinor, currencySymbol)}
                              </span>
                              <button
                                type="button"
                                onClick={() => removeSavingsContribution(c.id)}
                                className="text-[#94A3B8] hover:text-[#EF6461]"
                                aria-label="Remove contribution"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {archivedGoals.length > 0 && (
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4 dark:border-[#1E293B] dark:bg-[#111827]">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#64748B]">
            Archived Goals ({archivedGoals.length})
          </p>
          <div className="space-y-2">
            {archivedGoals.map((g) => (
              <div key={g.id} className="flex items-center justify-between text-sm">
                <span className="text-[#64748B] dark:text-slate-300">{g.name}</span>
                <button
                  type="button"
                  onClick={() => editSavingsGoal(g.id, { isArchived: false })}
                  className="text-xs font-semibold text-[#2563EB] hover:underline"
                >
                  Restore
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Create / Edit Goal Modal */}
      <Modal
        isOpen={goalModalOpen}
        onClose={() => setGoalModalOpen(false)}
        title={editingGoal ? 'Edit Savings Goal' : 'New Savings Goal'}
      >
        <form onSubmit={handleSaveGoal} className="space-y-4">
          {goalError && (
            <div className="rounded-xl border border-[#EF6461]/30 bg-[#EF6461]/10 px-3.5 py-2.5 text-sm text-[#b91c1c]">
              {goalError}
            </div>
          )}
          <div>
            <label
              htmlFor="goal-name"
              className="mb-1.5 block text-sm font-medium text-[#111827] dark:text-slate-200"
            >
              Goal Name
            </label>
            <input
              id="goal-name"
              type="text"
              value={goalName}
              onChange={(e) => setGoalName(e.target.value)}
              placeholder="e.g. Buy a laptop"
              className="w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-sm text-[#111827] focus:border-[#2563EB] focus:outline-none dark:border-[#1E293B] dark:bg-[#1E293B] dark:text-white"
              autoFocus
              required
            />
          </div>
          <div>
            <label
              htmlFor="goal-target"
              className="mb-1.5 block text-sm font-medium text-[#111827] dark:text-slate-200"
            >
              Target Amount ({currencySymbol})
            </label>
            <input
              id="goal-target"
              type="text"
              inputMode="decimal"
              value={goalTarget}
              onChange={(e) => setGoalTarget(e.target.value)}
              placeholder="e.g. 50000"
              className="w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-base font-semibold tabular-nums text-[#111827] focus:border-[#2563EB] focus:outline-none dark:border-[#1E293B] dark:bg-[#1E293B] dark:text-white"
              required
            />
          </div>
          <div>
            <label
              htmlFor="goal-date"
              className="mb-1.5 block text-sm font-medium text-[#111827] dark:text-slate-200"
            >
              Target Date <span className="font-normal text-[#64748B]">(optional)</span>
            </label>
            <input
              id="goal-date"
              type="date"
              value={goalDate}
              onChange={(e) => setGoalDate(e.target.value)}
              className="w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-sm text-[#111827] focus:border-[#2563EB] focus:outline-none dark:border-[#1E293B] dark:bg-[#1E293B] dark:text-white"
            />
          </div>
          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setGoalModalOpen(false)}
              className="rounded-xl border border-[#E2E8F0] px-4 py-2 text-sm font-medium text-[#111827] dark:border-[#1E293B] dark:text-slate-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingGoal}
              className="rounded-xl bg-[#2563EB] px-5 py-2 text-sm font-semibold text-white hover:bg-[#1d4ed8] disabled:opacity-60"
            >
              {savingGoal ? 'Saving...' : editingGoal ? 'Update Goal' : 'Create Goal'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Contribution Modal */}
      <Modal
        isOpen={Boolean(contribGoal)}
        onClose={() => setContribGoal(null)}
        title={
          contribType === 'withdrawal'
            ? `Withdraw from ${contribGoal?.name}`
            : `Add Savings to ${contribGoal?.name}`
        }
      >
        <form onSubmit={handleSaveContrib} className="space-y-4">
          {contribError && (
            <div className="rounded-xl border border-[#EF6461]/30 bg-[#EF6461]/10 px-3.5 py-2.5 text-sm text-[#b91c1c]">
              {contribError}
            </div>
          )}
          <div>
            <label
              htmlFor="contrib-amount"
              className="mb-1.5 block text-sm font-medium text-[#111827] dark:text-slate-200"
            >
              Amount ({currencySymbol})
            </label>
            <input
              id="contrib-amount"
              type="text"
              inputMode="decimal"
              value={contribAmount}
              onChange={(e) => setContribAmount(e.target.value)}
              placeholder="e.g. 2000"
              className="w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-base font-semibold tabular-nums text-[#111827] focus:border-[#2563EB] focus:outline-none dark:border-[#1E293B] dark:bg-[#1E293B] dark:text-white"
              autoFocus
              required
            />
          </div>
          <div>
            <label
              htmlFor="contrib-date"
              className="mb-1.5 block text-sm font-medium text-[#111827] dark:text-slate-200"
            >
              Date
            </label>
            <input
              id="contrib-date"
              type="date"
              value={contribDate}
              onChange={(e) => setContribDate(e.target.value)}
              className="w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-sm text-[#111827] focus:border-[#2563EB] focus:outline-none dark:border-[#1E293B] dark:bg-[#1E293B] dark:text-white"
              required
            />
          </div>
          <div>
            <label
              htmlFor="contrib-note"
              className="mb-1.5 block text-sm font-medium text-[#111827] dark:text-slate-200"
            >
              Note <span className="font-normal text-[#64748B]">(optional)</span>
            </label>
            <input
              id="contrib-note"
              type="text"
              value={contribNote}
              onChange={(e) => setContribNote(e.target.value)}
              placeholder="e.g. Monthly savings transfer"
              className="w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-sm text-[#111827] focus:border-[#2563EB] focus:outline-none dark:border-[#1E293B] dark:bg-[#1E293B] dark:text-white"
            />
          </div>
          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setContribGoal(null)}
              className="rounded-xl border border-[#E2E8F0] px-4 py-2 text-sm font-medium text-[#111827] dark:border-[#1E293B] dark:text-slate-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingContrib}
              className="rounded-xl bg-[#2563EB] px-5 py-2 text-sm font-semibold text-white hover:bg-[#1d4ed8] disabled:opacity-60"
            >
              {savingContrib ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteGoalTarget)}
        onClose={() => setDeleteGoalTarget(null)}
        onConfirm={async () => {
          if (!deleteGoalTarget) return;
          setDeletingGoal(true);
          try {
            await removeSavingsGoal(deleteGoalTarget.id);
            setDeleteGoalTarget(null);
          } finally {
            setDeletingGoal(false);
          }
        }}
        title="Delete Savings Goal?"
        message={`Deleting "${deleteGoalTarget?.name}" will also remove its contribution history.`}
        confirmLabel="Delete Goal"
        loading={deletingGoal}
      />
    </div>
  );
}
