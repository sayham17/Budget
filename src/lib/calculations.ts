import type {
  BalanceReconciliationSummary,
  Category,
  CategorySummary,
  Expense,
  Income,
  MonthlyBudget,
  MonthlySummary,
  OpeningBalance,
  SavingsContribution,
  SavingsGoal,
  SpendingAlert,
} from '../types/finance';
import { formatCurrency, DEFAULT_CURRENCY_SYMBOL } from './currency';
import { getActiveDaysInMonth, shiftMonthKey } from './date';

export interface AlertPreferences {
  notify80Percent: boolean;
  notify100Percent: boolean;
  notifyOverspending: boolean;
}

const DEFAULT_ALERT_PREFS: AlertPreferences = {
  notify80Percent: true,
  notify100Percent: true,
  notifyOverspending: true,
};

/**
 * Calculates usage percentage safely without division-by-zero errors.
 * Returns 0 when budget is 0 and spent is 0; returns 100+ when budget is 0 and spent > 0.
 */
export function calculateUsagePercentage(spentMinor: number, budgetMinor: number): number {
  if (budgetMinor <= 0) {
    return spentMinor > 0 ? 100 : 0;
  }
  return Math.round((spentMinor / budgetMinor) * 1000) / 10;
}

/**
 * Evaluates spending alert thresholds:
 * - >= 80% and < 100%: approaching limit (warning)
 * - === 100%: budget reached (reached)
 * - > 100%: overspent (overspent)
 */
export function evaluateBudgetAlert(params: {
  scope: 'monthly' | 'category';
  categoryId?: string;
  name: string;
  budgetMinor: number;
  spentMinor: number;
  currencySymbol?: string;
  prefs?: AlertPreferences;
}): SpendingAlert | null {
  const {
    scope,
    categoryId,
    name,
    budgetMinor,
    spentMinor,
    currencySymbol = DEFAULT_CURRENCY_SYMBOL,
    prefs = DEFAULT_ALERT_PREFS,
  } = params;

  if (budgetMinor <= 0) {
    if (spentMinor > 0 && prefs.notifyOverspending && scope === 'category') {
      return {
        id: `${scope}-${categoryId ?? 'monthly'}-overspent`,
        scope,
        categoryId,
        name,
        severity: 'overspent',
        percentage: 100,
        budgetMinor,
        spentMinor,
        excessMinor: spentMinor,
        message: `You have spent ${formatCurrency(spentMinor, currencySymbol)} in ${name} with no allocated budget.`,
      };
    }
    return null;
  }

  const percentage = calculateUsagePercentage(spentMinor, budgetMinor);
  const excessMinor = spentMinor - budgetMinor;

  if (spentMinor > budgetMinor) {
    if (!prefs.notifyOverspending) return null;
    return {
      id: `${scope}-${categoryId ?? 'monthly'}-overspent`,
      scope,
      categoryId,
      name,
      severity: 'overspent',
      percentage,
      budgetMinor,
      spentMinor,
      excessMinor,
      message:
        scope === 'monthly'
          ? `You have exceeded your monthly budget by ${formatCurrency(excessMinor, currencySymbol)}.`
          : `You have exceeded your ${name} budget by ${formatCurrency(excessMinor, currencySymbol)}.`,
    };
  }

  if (spentMinor === budgetMinor) {
    if (!prefs.notify100Percent) return null;
    return {
      id: `${scope}-${categoryId ?? 'monthly'}-reached`,
      scope,
      categoryId,
      name,
      severity: 'reached',
      percentage: 100,
      budgetMinor,
      spentMinor,
      excessMinor: 0,
      message:
        scope === 'monthly'
          ? 'You have reached 100% of your monthly budget.'
          : `You have reached 100% of your ${name} budget.`,
    };
  }

  if (percentage >= 80) {
    if (!prefs.notify80Percent) return null;
    return {
      id: `${scope}-${categoryId ?? 'monthly'}-warning`,
      scope,
      categoryId,
      name,
      severity: 'warning',
      percentage,
      budgetMinor,
      spentMinor,
      excessMinor: 0,
      message:
        scope === 'monthly'
          ? `You have used ${Math.round(percentage)}% of your monthly budget.`
          : `You're getting close to your ${name} budget (${Math.round(percentage)}% used).`,
    };
  }

  return null;
}

/**
 * Computes the complete financial summary for a given month.
 * Strict rules:
 * - Only sums expenses & income whose monthKey === selected monthKey.
 * - Never clamps negative remaining balances to zero.
 * - Handles zero budgets without NaN/Infinity.
 */
export function calculateMonthlySummary(params: {
  monthKey: string;
  monthlyBudgets: MonthlyBudget[];
  categories: Category[];
  expenses: Expense[];
  income: Income[];
  currencySymbol?: string;
  timezone?: string;
  alertPrefs?: AlertPreferences;
}): MonthlySummary {
  const {
    monthKey,
    monthlyBudgets,
    categories,
    expenses,
    income,
    currencySymbol = DEFAULT_CURRENCY_SYMBOL,
    timezone,
    alertPrefs = DEFAULT_ALERT_PREFS,
  } = params;

  const activeBudget = monthlyBudgets.find((b) => b.monthKey === monthKey);
  const budgetMinor = activeBudget ? activeBudget.amountMinor : 0;

  const monthExpenses = expenses.filter((e) => e.monthKey === monthKey);
  const monthIncome = income.filter((i) => i.monthKey === monthKey);

  const totalSpentMinor = monthExpenses.reduce((sum, e) => sum + e.amountMinor, 0);
  const totalIncomeMinor = monthIncome.reduce((sum, i) => sum + i.amountMinor, 0);

  // Remaining Monthly Budget = Monthly Budget - Total Spent (negative allowed!)
  const remainingBudgetMinor = budgetMinor - totalSpentMinor;
  const usagePercentage = calculateUsagePercentage(totalSpentMinor, budgetMinor);

  const activeCategories = categories.filter((c) => !c.isArchived);
  const totalAllocatedMinor = activeCategories.reduce((sum, c) => sum + c.budgetMinor, 0);
  const unallocatedBudgetMinor = budgetMinor - totalAllocatedMinor;
  const isOverAllocated = totalAllocatedMinor > budgetMinor && budgetMinor > 0;
  const overAllocatedMinor = Math.max(0, totalAllocatedMinor - budgetMinor);

  const alerts: SpendingAlert[] = [];
  const monthlyAlert = evaluateBudgetAlert({
    scope: 'monthly',
    name: 'Monthly Budget',
    budgetMinor,
    spentMinor: totalSpentMinor,
    currencySymbol,
    prefs: alertPrefs,
  });
  if (monthlyAlert) {
    alerts.push(monthlyAlert);
  }

  const categorySummaries: CategorySummary[] = activeCategories.map((category) => {
    const catExpenses = monthExpenses.filter((e) => e.categoryId === category.id);
    const spentMinor = catExpenses.reduce((sum, e) => sum + e.amountMinor, 0);
    const remainingMinor = category.budgetMinor - spentMinor;
    const catUsage = calculateUsagePercentage(spentMinor, category.budgetMinor);

    const catAlert = evaluateBudgetAlert({
      scope: 'category',
      categoryId: category.id,
      name: category.name,
      budgetMinor: category.budgetMinor,
      spentMinor,
      currencySymbol,
      prefs: alertPrefs,
    });

    if (catAlert) {
      alerts.push(catAlert);
    }

    return {
      category,
      allocatedMinor: category.budgetMinor,
      spentMinor,
      remainingMinor,
      usagePercentage: catUsage,
      transactionCount: catExpenses.length,
      alert: catAlert,
    };
  });

  const highestSpendingCategory =
    categorySummaries
      .filter((cs) => cs.spentMinor > 0)
      .sort((a, b) => b.spentMinor - a.spentMinor)[0] ?? null;

  const activeDays = getActiveDaysInMonth(monthKey, timezone);
  const averageDailySpendingMinor = Math.round(totalSpentMinor / activeDays);

  return {
    monthKey,
    budgetMinor,
    totalSpentMinor,
    remainingBudgetMinor,
    usagePercentage,
    totalIncomeMinor,
    totalAllocatedMinor,
    unallocatedBudgetMinor,
    isOverAllocated,
    overAllocatedMinor,
    transactionCount: monthExpenses.length,
    averageDailySpendingMinor,
    highestSpendingCategory,
    categories: categorySummaries,
    alerts,
  };
}

/**
 * Calculates saved amount, remaining amount, and progress percentage for a savings goal.
 */
export function calculateSavingsGoalProgress(
  goal: SavingsGoal,
  contributions: SavingsContribution[]
): {
  savedMinor: number;
  remainingMinor: number;
  percentage: number;
  isCompleted: boolean;
} {
  const goalContribs = contributions.filter((c) => c.goalId === goal.id);
  const savedMinor = goalContribs.reduce((sum, c) => {
    if (c.contributionType === 'withdrawal') {
      return sum - c.amountMinor;
    }
    // Both 'deposit' and 'correction' (if positive) add; or correction can adjust
    return sum + c.amountMinor;
  }, 0);

  const remainingMinor = goal.targetMinor - savedMinor;
  const percentage =
    goal.targetMinor > 0 ? Math.min(100, Math.max(0, Math.round((savedMinor / goal.targetMinor) * 1000) / 10)) : 0;

  return {
    savedMinor,
    remainingMinor,
    percentage,
    isCompleted: savedMinor >= goal.targetMinor && goal.targetMinor > 0,
  };
}

/**
 * Calculates expected available balance for Money Check reconciliation.
 * Expected Balance = Opening Balance + Total Income - Total Expenses - Net Savings Deposits.
 * Never uses Monthly Budget as bank balance!
 */
export function calculateBalanceReconciliation(params: {
  openingBalance: OpeningBalance | null;
  income: Income[];
  expenses: Expense[];
  contributions: SavingsContribution[];
}): BalanceReconciliationSummary {
  const { openingBalance, income, expenses, contributions } = params;

  const hasOpeningBalance = openingBalance !== null;
  const openingBalanceMinor = openingBalance ? openingBalance.amountMinor : 0;
  const hasIncome = income.length > 0;

  // Filter transactions on or after opening balance effectiveDate if set
  const effectiveDate = openingBalance?.effectiveDate;

  const relevantIncome = effectiveDate
    ? income.filter((i) => i.incomeDate >= effectiveDate)
    : income;
  const relevantExpenses = effectiveDate
    ? expenses.filter((e) => e.expenseDate >= effectiveDate)
    : expenses;
  const relevantContribs = effectiveDate
    ? contributions.filter((c) => c.contributionDate >= effectiveDate)
    : contributions;

  const totalIncomeMinor = relevantIncome.reduce((sum, i) => sum + i.amountMinor, 0);
  const totalExpensesMinor = relevantExpenses.reduce((sum, e) => sum + e.amountMinor, 0);

  const netSavingsTransferredMinor = relevantContribs.reduce((sum, c) => {
    if (c.contributionType === 'withdrawal') return sum - c.amountMinor;
    return sum + c.amountMinor;
  }, 0);

  const expectedBalanceMinor =
    openingBalanceMinor + totalIncomeMinor - totalExpensesMinor - netSavingsTransferredMinor;

  let incompleteReason: string | undefined;
  if (!hasOpeningBalance && !hasIncome) {
    incompleteReason =
      'Set your opening balance and record your income to make the expected balance comparison accurate.';
  } else if (!hasOpeningBalance) {
    incompleteReason =
      'Opening balance is not configured yet. Set an opening balance for accurate reconciliation.';
  } else if (!hasIncome) {
    incompleteReason =
      'No income records found. Add your income if you received money since your opening balance.';
  }

  return {
    hasOpeningBalance,
    hasIncome,
    openingBalanceMinor,
    totalIncomeMinor,
    totalExpensesMinor,
    netSavingsTransferredMinor,
    expectedBalanceMinor,
    isComplete: hasOpeningBalance,
    incompleteReason,
  };
}

/**
 * Generates multi-month trend data (up to `monthsCount` months ending at `endMonthKey`).
 */
export function calculateMonthlyTrend(params: {
  endMonthKey: string;
  monthsCount: number;
  monthlyBudgets: MonthlyBudget[];
  expenses: Expense[];
  income: Income[];
}): Array<{
  monthKey: string;
  budgetMinor: number;
  spentMinor: number;
  incomeMinor: number;
}> {
  const { endMonthKey, monthsCount, monthlyBudgets, expenses, income } = params;
  const result = [];

  for (let i = monthsCount - 1; i >= 0; i--) {
    const mKey = shiftMonthKey(endMonthKey, -i);
    const budget = monthlyBudgets.find((b) => b.monthKey === mKey)?.amountMinor ?? 0;
    const spent = expenses
      .filter((e) => e.monthKey === mKey)
      .reduce((sum, e) => sum + e.amountMinor, 0);
    const inc = income
      .filter((incItem) => incItem.monthKey === mKey)
      .reduce((sum, incItem) => sum + incItem.amountMinor, 0);

    result.push({
      monthKey: mKey,
      budgetMinor: budget,
      spentMinor: spent,
      incomeMinor: inc,
    });
  }

  return result;
}
