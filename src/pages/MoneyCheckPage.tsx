import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Info,
  Scale,
  Trash2,
} from 'lucide-react';
import { Modal } from '../components/ui/Modal';
import { useApp } from '../context/AppContext';
import { formatCurrency, minorToInputString, parseToMinorUnits } from '../lib/currency';
import { formatDisplayDate, getTodayDateString } from '../lib/date';

export function MoneyCheckPage() {
  const {
    openingBalance,
    balanceChecks,
    reconciliationSummary,
    currencySymbol,
    timezone,
    saveOpeningBalance,
    recordBalanceCheck,
    removeBalanceCheck,
    setActiveRoute,
  } = useApp();

  const [openingModalOpen, setOpeningModalOpen] = useState(false);
  const [openingAmount, setOpeningAmount] = useState('');
  const [openingDate, setOpeningDate] = useState(() => getTodayDateString(timezone));
  const [openingNote, setOpeningNote] = useState('');
  const [savingOpening, setSavingOpening] = useState(false);

  const [actualAmount, setActualAmount] = useState('');
  const [checkNote, setCheckNote] = useState('');
  const [checking, setChecking] = useState(false);
  const [checkError, setCheckError] = useState<string | null>(null);

  useEffect(() => {
    if (openingModalOpen) {
      setOpeningAmount(openingBalance ? minorToInputString(openingBalance.amountMinor) : '');
      setOpeningDate(openingBalance?.effectiveDate ?? getTodayDateString(timezone));
      setOpeningNote(openingBalance?.note ?? 'Initial cash & bank balance');
    }
  }, [openingModalOpen, openingBalance, timezone]);

  const handleSaveOpening = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingOpening) return;
    const amountMinor = parseToMinorUnits(openingAmount || '0');
    if (!Number.isFinite(amountMinor)) return;
    setSavingOpening(true);
    try {
      await saveOpeningBalance({
        amountMinor,
        effectiveDate: openingDate,
        note: openingNote,
      });
      setOpeningModalOpen(false);
    } finally {
      setSavingOpening(false);
    }
  };

  const handleRunCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    if (checking) return;
    setCheckError(null);

    const actualMinor = parseToMinorUnits(actualAmount);
    if (!Number.isFinite(actualMinor)) {
      setCheckError('Please enter your actual cash/account balance.');
      return;
    }

    setChecking(true);
    try {
      await recordBalanceCheck({
        expectedMinor: reconciliationSummary.expectedBalanceMinor,
        actualMinor,
        note: checkNote,
      });
      setActualAmount('');
      setCheckNote('');
    } catch (err) {
      setCheckError(err instanceof Error ? err.message : 'Failed to save balance check.');
    } finally {
      setChecking(false);
    }
  };

  const latestCheck = balanceChecks[0] ?? null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#111827] sm:text-2xl dark:text-white">
            Money Check
          </h1>
          <p className="text-sm text-[#64748B] dark:text-slate-400">
            Compare your expected balance against your actual cash or bank balance
          </p>
        </div>
        <button
          type="button"
          onClick={() => setOpeningModalOpen(true)}
          className="rounded-xl border border-[#E2E8F0] bg-white px-4 py-2 text-sm font-semibold text-[#111827] hover:bg-[#F8FAFC] dark:border-[#1E293B] dark:bg-[#111827] dark:text-white dark:hover:bg-[#1E293B]"
        >
          {openingBalance ? 'Edit Opening Balance' : 'Set Opening Balance'}
        </button>
      </div>

      {/* Incomplete Data Notice */}
      {reconciliationSummary.incompleteReason && (
        <div className="flex items-start gap-3 rounded-xl border border-[#F59E0B]/40 bg-[#F59E0B]/10 px-4 py-3 text-sm text-[#92400e] dark:text-[#fcd34d]">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#F59E0B]" />
          <p>{reconciliationSummary.incompleteReason}</p>
        </div>
      )}

      {/* Expected Balance Breakdown */}
      <div className="rounded-2xl bg-[#111827] p-5 text-white sm:p-6 dark:border dark:border-[#1E293B]">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Expected Available Balance
            </p>
            <p className="mt-1 text-3xl font-bold tabular-nums text-[#34D399]">
              {formatCurrency(reconciliationSummary.expectedBalanceMinor, currencySymbol)}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Calculated from your opening balance, income, expenses, and savings transfers (not
              your monthly budget).
            </p>
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#1E293B] text-[#3B82F6]">
            <Scale className="h-5 w-5" />
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 border-t border-[#1E293B] pt-4 text-xs sm:grid-cols-4">
          <div>
            <p className="text-slate-400">Opening Balance</p>
            <p className="mt-0.5 font-semibold tabular-nums text-white">
              {formatCurrency(reconciliationSummary.openingBalanceMinor, currencySymbol)}
            </p>
          </div>
          <div>
            <p className="text-slate-400">+ Total Income</p>
            <p className="mt-0.5 font-semibold tabular-nums text-[#34D399]">
              {formatCurrency(reconciliationSummary.totalIncomeMinor, currencySymbol)}
            </p>
          </div>
          <div>
            <p className="text-slate-400">- Total Expenses</p>
            <p className="mt-0.5 font-semibold tabular-nums text-[#EF6461]">
              {formatCurrency(reconciliationSummary.totalExpensesMinor, currencySymbol)}
            </p>
          </div>
          <div>
            <p className="text-slate-400">- Net Savings</p>
            <p className="mt-0.5 font-semibold tabular-nums text-slate-200">
              {formatCurrency(reconciliationSummary.netSavingsTransferredMinor, currencySymbol)}
            </p>
          </div>
        </div>
      </div>

      {/* Enter Actual Balance Form */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 dark:border-[#1E293B] dark:bg-[#111827]">
          <h2 className="text-base font-semibold text-[#111827] dark:text-white">
            Check Your Actual Balance
          </h2>
          <p className="mt-1 text-xs text-[#64748B] dark:text-slate-400">
            Count your cash and bank balance right now and compare it with your expected balance.
          </p>

          <form onSubmit={handleRunCheck} className="mt-4 space-y-4">
            {checkError && (
              <div className="rounded-xl border border-[#EF6461]/30 bg-[#EF6461]/10 px-3.5 py-2.5 text-sm text-[#b91c1c]">
                {checkError}
              </div>
            )}

            <div>
              <label
                htmlFor="actual-balance"
                className="mb-1.5 block text-sm font-medium text-[#111827] dark:text-slate-200"
              >
                Actual Balance ({currencySymbol})
              </label>
              <input
                id="actual-balance"
                type="text"
                inputMode="decimal"
                value={actualAmount}
                onChange={(e) => setActualAmount(e.target.value)}
                placeholder="e.g. 2000"
                className="w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-base font-semibold tabular-nums text-[#111827] focus:border-[#2563EB] focus:outline-none dark:border-[#1E293B] dark:bg-[#1E293B] dark:text-white"
                required
              />
            </div>

            <div>
              <label
                htmlFor="check-note"
                className="mb-1.5 block text-sm font-medium text-[#111827] dark:text-slate-200"
              >
                Note <span className="font-normal text-[#64748B]">(optional)</span>
              </label>
              <input
                id="check-note"
                type="text"
                value={checkNote}
                onChange={(e) => setCheckNote(e.target.value)}
                placeholder="e.g. Wallet + bKash + Bank check"
                className="w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-sm text-[#111827] focus:border-[#2563EB] focus:outline-none dark:border-[#1E293B] dark:bg-[#1E293B] dark:text-white"
              />
            </div>

            <button
              type="submit"
              disabled={checking}
              className="w-full rounded-xl bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1d4ed8] disabled:opacity-60"
            >
              {checking ? 'Checking...' : 'Compare & Save Check'}
            </button>
          </form>
        </section>

        {/* Latest Comparison Result */}
        <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 dark:border-[#1E293B] dark:bg-[#111827]">
          <h2 className="text-base font-semibold text-[#111827] dark:text-white">
            Latest Check Result
          </h2>
          {!latestCheck ? (
            <div className="py-10 text-center text-sm text-[#64748B] dark:text-slate-400">
              No balance checks recorded yet. Enter your actual balance to compare.
            </div>
          ) : (
            <div className="mt-4 space-y-4">
              <div className="grid grid-cols-3 gap-3 rounded-xl bg-[#F8FAFC] p-4 dark:bg-[#1E293B]">
                <div>
                  <p className="text-[11px] text-[#64748B] dark:text-slate-400">Expected</p>
                  <p className="mt-0.5 text-sm font-bold tabular-nums text-[#111827] dark:text-white">
                    {formatCurrency(latestCheck.expectedMinor, currencySymbol)}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[#64748B] dark:text-slate-400">Actual</p>
                  <p className="mt-0.5 text-sm font-bold tabular-nums text-[#111827] dark:text-white">
                    {formatCurrency(latestCheck.actualMinor, currencySymbol)}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[#64748B] dark:text-slate-400">Difference</p>
                  <p
                    className={`mt-0.5 text-sm font-bold tabular-nums ${
                      latestCheck.differenceMinor === 0
                        ? 'text-[#059669] dark:text-[#34D399]'
                        : latestCheck.differenceMinor < 0
                          ? 'text-[#EF6461]'
                          : 'text-[#F59E0B]'
                    }`}
                  >
                    {latestCheck.differenceMinor > 0 ? '+' : ''}
                    {formatCurrency(latestCheck.differenceMinor, currencySymbol)}
                  </p>
                </div>
              </div>

              {latestCheck.differenceMinor === 0 ? (
                <div className="flex items-start gap-2.5 rounded-xl bg-[#D1FAE5]/70 p-3.5 text-sm text-[#065f46]">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#059669]" />
                  <p>Your expected and actual balances match! Everything is accounted for.</p>
                </div>
              ) : (
                <div className="space-y-3 rounded-xl border border-[#EF6461]/30 bg-[#EF6461]/10 p-3.5 text-sm text-[#991b1b] dark:text-[#fca5a5]">
                  <div className="flex items-start gap-2.5">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#EF6461]" />
                    <p>
                      There&apos;s a{' '}
                      <strong>
                        {formatCurrency(Math.abs(latestCheck.differenceMinor), currencySymbol)}
                      </strong>{' '}
                      difference between your expected and actual balance. Review your recent
                      transactions to find the reason.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveRoute('expenses')}
                    className="text-xs font-semibold text-[#2563EB] hover:underline"
                  >
                    Review Recent Transactions &rarr;
                  </button>
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      {/* Previous Balance Checks History */}
      {balanceChecks.length > 0 && (
        <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 dark:border-[#1E293B] dark:bg-[#111827]">
          <h2 className="mb-3 text-base font-semibold text-[#111827] dark:text-white">
            Previous Balance Checks
          </h2>
          <div className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B]">
            {balanceChecks.map((chk) => (
              <div key={chk.id} className="flex items-center justify-between gap-3 py-3">
                <div>
                  <p className="text-sm font-medium text-[#111827] dark:text-white">
                    {formatDisplayDate(chk.checkDate)}
                    {chk.note ? ` • ${chk.note}` : ''}
                  </p>
                  <p className="text-xs text-[#64748B] tabular-nums dark:text-slate-400">
                    Expected {formatCurrency(chk.expectedMinor, currencySymbol)} vs Actual{' '}
                    {formatCurrency(chk.actualMinor, currencySymbol)}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span
                    className={`text-sm font-bold tabular-nums ${
                      chk.differenceMinor === 0
                        ? 'text-[#059669] dark:text-[#34D399]'
                        : chk.differenceMinor < 0
                          ? 'text-[#EF6461]'
                          : 'text-[#F59E0B]'
                    }`}
                  >
                    {chk.differenceMinor > 0 ? '+' : ''}
                    {formatCurrency(chk.differenceMinor, currencySymbol)}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeBalanceCheck(chk.id)}
                    className="rounded-lg p-1.5 text-[#64748B] hover:text-[#EF6461]"
                    aria-label="Delete balance check"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Opening Balance Modal */}
      <Modal
        isOpen={openingModalOpen}
        onClose={() => setOpeningModalOpen(false)}
        title="Opening Balance"
        subtitle="Your starting cash and bank balance before tracking in MyBudget"
      >
        <form onSubmit={handleSaveOpening} className="space-y-4">
          <div>
            <label
              htmlFor="opening-amt"
              className="mb-1.5 block text-sm font-medium text-[#111827] dark:text-slate-200"
            >
              Opening Balance ({currencySymbol})
            </label>
            <input
              id="opening-amt"
              type="text"
              inputMode="decimal"
              value={openingAmount}
              onChange={(e) => setOpeningAmount(e.target.value)}
              placeholder="e.g. 5000"
              className="w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-base font-semibold tabular-nums text-[#111827] focus:border-[#2563EB] focus:outline-none dark:border-[#1E293B] dark:bg-[#1E293B] dark:text-white"
              autoFocus
              required
            />
          </div>
          <div>
            <label
              htmlFor="opening-date"
              className="mb-1.5 block text-sm font-medium text-[#111827] dark:text-slate-200"
            >
              Effective Date
            </label>
            <input
              id="opening-date"
              type="date"
              value={openingDate}
              onChange={(e) => setOpeningDate(e.target.value)}
              className="w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-sm text-[#111827] focus:border-[#2563EB] focus:outline-none dark:border-[#1E293B] dark:bg-[#1E293B] dark:text-white"
              required
            />
          </div>
          <div>
            <label
              htmlFor="opening-note"
              className="mb-1.5 block text-sm font-medium text-[#111827] dark:text-slate-200"
            >
              Note
            </label>
            <input
              id="opening-note"
              type="text"
              value={openingNote}
              onChange={(e) => setOpeningNote(e.target.value)}
              className="w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-sm text-[#111827] focus:border-[#2563EB] focus:outline-none dark:border-[#1E293B] dark:bg-[#1E293B] dark:text-white"
            />
          </div>
          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setOpeningModalOpen(false)}
              className="rounded-xl border border-[#E2E8F0] px-4 py-2 text-sm font-medium text-[#111827] dark:border-[#1E293B] dark:text-slate-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingOpening}
              className="rounded-xl bg-[#2563EB] px-5 py-2 text-sm font-semibold text-white hover:bg-[#1d4ed8]"
            >
              {savingOpening ? 'Saving...' : 'Save Opening Balance'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
