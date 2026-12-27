import { describe, expect, it } from 'vitest';
import {
  calculateBalanceReconciliation,
  calculateMonthlySummary,
  calculateMonthlyTrend,
  calculateSavingsGoalProgress,
  calculateUsagePercentage,
  evaluateBudgetAlert,
} from '../calculations';
import { formatCurrency, minorToInputString, parseToMinorUnits } from '../currency';
import type {
  Category,
  Expense,
  Income,
  MonthlyBudget,
  OpeningBalance,
  SavingsContribution,
  SavingsGoal,
} from '../../types/finance';

const USER_ID = 'user-1';

describe('Currency & Minor Unit Arithmetic', () => {
  it('parses decimal strings without floating-point drift', () => {
    expect(parseToMinorUnits('5000')).toBe(500000);
    expect(parseToMinorUnits('450.50')).toBe(45050);
    expect(parseToMinorUnits('450.5')).toBe(45050);
    expect(parseToMinorUnits('1,250.75')).toBe(125075);
    expect(parseToMinorUnits('৳1,250')).toBe(125000);
    expect(parseToMinorUnits('0.01')).toBe(1);
    expect(parseToMinorUnits('19.99')).toBe(1999);
  });

  it('formats BDT currency accurately', () => {
    expect(formatCurrency(500000)).toBe('৳5,000');
    expect(formatCurrency(125000)).toBe('৳1,250');
    expect(formatCurrency(45050)).toBe('৳450.50');
    expect(formatCurrency(-50000)).toBe('-৳500');
    expect(formatCurrency(0)).toBe('৳0');
  });

  it('converts minor units back to clean input strings', () => {
    expect(minorToInputString(500000)).toBe('5000');
    expect(minorToInputString(45050)).toBe('450.50');
    expect(minorToInputString(45005)).toBe('450.05');
  });
});

describe('Financial Calculation Engine', () => {
  const budgets: MonthlyBudget[] = [
    {
      id: 'b-1',
      userId: USER_ID,
      monthKey: '2026-12',
      amountMinor: 500000, // ৳5,000
      createdAt: '',
      updatedAt: '',
    },
  ];

  const categories: Category[] = [
    {
      id: 'cat-food',
      userId: USER_ID,
      name: 'Food & Eating',
      icon: 'Utensils',
      budgetMinor: 200000, // ৳2,000
      isArchived: false,
      sortOrder: 0,
      createdAt: '',
      updatedAt: '',
    },
    {
      id: 'cat-transport',
      userId: USER_ID,
      name: 'Transportation',
      icon: 'Bus',
      budgetMinor: 80000, // ৳800
      isArchived: false,
      sortOrder: 1,
      createdAt: '',
      updatedAt: '',
    },
  ];

  const expenses: Expense[] = [
    {
      id: 'e-1',
      userId: USER_ID,
      categoryId: 'cat-food',
      amountMinor: 165000, // ৳1,650 (82.5% of 2000)
      expenseDate: '2026-12-05',
      monthKey: '2026-12',
      description: 'Groceries',
      createdAt: '',
      updatedAt: '',
    },
    {
      id: 'e-2',
      userId: USER_ID,
      categoryId: 'cat-transport',
      amountMinor: 92000, // ৳920 (overspent by ৳120)
      expenseDate: '2026-12-10',
      monthKey: '2026-12',
      description: 'Bus & Rickshaw',
      createdAt: '',
      updatedAt: '',
    },
    {
      id: 'e-prev',
      userId: USER_ID,
      categoryId: 'cat-food',
      amountMinor: 50000,
      expenseDate: '2026-11-15',
      monthKey: '2026-11',
      description: 'November expense should not affect December',
      createdAt: '',
      updatedAt: '',
    },
  ];

  const income: Income[] = [
    {
      id: 'i-1',
      userId: USER_ID,
      amountMinor: 1500000, // ৳15,000
      incomeDate: '2026-12-01',
      monthKey: '2026-12',
      source: 'Salary',
      description: 'Monthly salary',
      createdAt: '',
      updatedAt: '',
    },
  ];

  it('computes monthly totals, category totals, and unallocated budget accurately', () => {
    const summary = calculateMonthlySummary({
      monthKey: '2026-12',
      monthlyBudgets: budgets,
      categories,
      expenses,
      income,
    });

    expect(summary.budgetMinor).toBe(500000);
    expect(summary.totalSpentMinor).toBe(257000); // 1650 + 920 = 2570
    expect(summary.remainingBudgetMinor).toBe(243000); // 5000 - 2570 = 2430
    expect(summary.usagePercentage).toBe(51.4);
    expect(summary.totalIncomeMinor).toBe(1500000);
    expect(summary.totalAllocatedMinor).toBe(280000); // 2000 + 800
    expect(summary.unallocatedBudgetMinor).toBe(220000); // 5000 - 2800
    expect(summary.transactionCount).toBe(2);
    expect(summary.highestSpendingCategory?.category.id).toBe('cat-food');

    const transportSummary = summary.categories.find((c) => c.category.id === 'cat-transport');
    expect(transportSummary?.remainingMinor).toBe(-12000); // Negative remaining preserved!
    expect(transportSummary?.alert?.severity).toBe('overspent');

    const foodSummary = summary.categories.find((c) => c.category.id === 'cat-food');
    expect(foodSummary?.alert?.severity).toBe('warning'); // 82.5% -> 80% warning
  });

  it('handles zero budget without division-by-zero errors', () => {
    expect(calculateUsagePercentage(0, 0)).toBe(0);
    expect(calculateUsagePercentage(10000, 0)).toBe(100);

    const summary = calculateMonthlySummary({
      monthKey: '2026-10',
      monthlyBudgets: [],
      categories,
      expenses: [],
      income: [],
    });

    expect(summary.budgetMinor).toBe(0);
    expect(summary.usagePercentage).toBe(0);
    expect(summary.remainingBudgetMinor).toBe(0);
  });

  it('evaluates 80%, 100%, and >100% spending alerts properly', () => {
    const warn = evaluateBudgetAlert({
      scope: 'monthly',
      name: 'Monthly Budget',
      budgetMinor: 100000,
      spentMinor: 80000,
    });
    expect(warn?.severity).toBe('warning');

    const reached = evaluateBudgetAlert({
      scope: 'monthly',
      name: 'Monthly Budget',
      budgetMinor: 100000,
      spentMinor: 100000,
    });
    expect(reached?.severity).toBe('reached');

    const over = evaluateBudgetAlert({
      scope: 'category',
      categoryId: 'c1',
      name: 'Transportation',
      budgetMinor: 80000,
      spentMinor: 92000,
    });
    expect(over?.severity).toBe('overspent');
    expect(over?.excessMinor).toBe(12000);
    expect(over?.message).toContain('৳120');
  });

  it('calculates savings goal progress with deposits and withdrawals', () => {
    const goal: SavingsGoal = {
      id: 'g-1',
      userId: USER_ID,
      name: 'Buy a laptop',
      targetMinor: 5000000, // ৳50,000
      isArchived: false,
      createdAt: '',
      updatedAt: '',
    };

    const contribs: SavingsContribution[] = [
      {
        id: 'sc-1',
        userId: USER_ID,
        goalId: 'g-1',
        amountMinor: 1500000,
        contributionType: 'deposit',
        contributionDate: '2026-12-01',
        note: 'Initial deposit',
        createdAt: '',
        updatedAt: '',
      },
      {
        id: 'sc-2',
        userId: USER_ID,
        goalId: 'g-1',
        amountMinor: 300000,
        contributionType: 'withdrawal',
        contributionDate: '2026-12-10',
        note: 'Emergency',
        createdAt: '',
        updatedAt: '',
      },
    ];

    const progress = calculateSavingsGoalProgress(goal, contribs);
    expect(progress.savedMinor).toBe(1200000); // ৳12,000
    expect(progress.remainingMinor).toBe(3800000); // ৳38,000
    expect(progress.percentage).toBe(24);
    expect(progress.isCompleted).toBe(false);
  });

  it('calculates Money Check expected balance using opening balance + income - expenses - net savings', () => {
    const opening: OpeningBalance = {
      id: 'ob-1',
      userId: USER_ID,
      amountMinor: 500000, // ৳5,000
      effectiveDate: '2026-12-01',
      note: 'Opening',
      createdAt: '',
      updatedAt: '',
    };

    const result = calculateBalanceReconciliation({
      openingBalance: opening,
      income: [
        {
          id: 'i-1',
          userId: USER_ID,
          amountMinor: 1000000, // +10,000
          incomeDate: '2026-12-02',
          monthKey: '2026-12',
          source: 'Salary',
          description: '',
          createdAt: '',
          updatedAt: '',
        },
      ],
      expenses: [
        {
          id: 'e-1',
          userId: USER_ID,
          categoryId: null,
          amountMinor: 1250000, // -12,500
          expenseDate: '2026-12-05',
          monthKey: '2026-12',
          description: 'Rent',
          createdAt: '',
          updatedAt: '',
        },
      ],
      contributions: [],
    });

    expect(result.isComplete).toBe(true);
    expect(result.expectedBalanceMinor).toBe(250000); // 5000 + 10000 - 12500 = ৳2,500
  });

  it('builds multi-month trend accurately', () => {
    const trend = calculateMonthlyTrend({
      endMonthKey: '2026-12',
      monthsCount: 3,
      monthlyBudgets: budgets,
      expenses,
      income,
    });
    expect(trend).toHaveLength(3);
    expect(trend[0].monthKey).toBe('2026-10');
    expect(trend[1].monthKey).toBe('2026-11');
    expect(trend[1].spentMinor).toBe(50000);
    expect(trend[2].monthKey).toBe('2026-12');
    expect(trend[2].spentMinor).toBe(257000);
  });
});
