export type ThemeMode = 'light' | 'dark';

export interface UserProfile {
  id: string;
  email: string;
  displayName: string;
  avatarUrl?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface UserPreferences {
  id: string;
  userId: string;
  currencyCode: string;
  currencySymbol: string;
  timezone: string;
  theme: ThemeMode;
  notify80Percent: boolean;
  notify100Percent: boolean;
  notifyOverspending: boolean;
  defaultMonthlyBudgetMinor: number;
  createdAt: string;
  updatedAt: string;
}

export interface MonthlyBudget {
  id: string;
  userId: string;
  monthKey: string; // YYYY-MM
  amountMinor: number;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  userId: string;
  name: string;
  icon: string;
  budgetMinor: number;
  isArchived: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface Expense {
  id: string;
  userId: string;
  categoryId: string | null;
  categoryNameSnapshot?: string;
  amountMinor: number;
  expenseDate: string; // YYYY-MM-DD
  monthKey: string; // YYYY-MM
  description: string;
  createdAt: string;
  updatedAt: string;
}

export interface Income {
  id: string;
  userId: string;
  amountMinor: number;
  incomeDate: string; // YYYY-MM-DD
  monthKey: string; // YYYY-MM
  source: string;
  description: string;
  createdAt: string;
  updatedAt: string;
}

export interface SavingsGoal {
  id: string;
  userId: string;
  name: string;
  targetMinor: number;
  targetDate?: string | null;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
}

export type ContributionType = 'deposit' | 'withdrawal' | 'correction';

export interface SavingsContribution {
  id: string;
  userId: string;
  goalId: string;
  amountMinor: number;
  contributionType: ContributionType;
  contributionDate: string; // YYYY-MM-DD
  note: string;
  createdAt: string;
  updatedAt: string;
}

export interface OpeningBalance {
  id: string;
  userId: string;
  amountMinor: number;
  effectiveDate: string; // YYYY-MM-DD
  note: string;
  createdAt: string;
  updatedAt: string;
}

export interface BalanceCheck {
  id: string;
  userId: string;
  expectedMinor: number;
  actualMinor: number;
  differenceMinor: number;
  checkDate: string; // ISO string
  note: string;
  createdAt: string;
  updatedAt: string;
}

export type AlertSeverity = 'warning' | 'reached' | 'overspent';

export interface SpendingAlert {
  id: string;
  scope: 'monthly' | 'category';
  categoryId?: string;
  name: string;
  severity: AlertSeverity;
  percentage: number;
  budgetMinor: number;
  spentMinor: number;
  excessMinor: number;
  message: string;
}

export interface CategorySummary {
  category: Category;
  allocatedMinor: number;
  spentMinor: number;
  remainingMinor: number;
  usagePercentage: number;
  transactionCount: number;
  alert: SpendingAlert | null;
}

export interface MonthlySummary {
  monthKey: string;
  budgetMinor: number;
  totalSpentMinor: number;
  remainingBudgetMinor: number;
  usagePercentage: number;
  totalIncomeMinor: number;
  totalAllocatedMinor: number;
  unallocatedBudgetMinor: number;
  isOverAllocated: boolean;
  overAllocatedMinor: number;
  transactionCount: number;
  averageDailySpendingMinor: number;
  highestSpendingCategory: CategorySummary | null;
  categories: CategorySummary[];
  alerts: SpendingAlert[];
}

export interface BalanceReconciliationSummary {
  hasOpeningBalance: boolean;
  hasIncome: boolean;
  openingBalanceMinor: number;
  totalIncomeMinor: number;
  totalExpensesMinor: number;
  netSavingsTransferredMinor: number;
  expectedBalanceMinor: number;
  isComplete: boolean;
  incompleteReason?: string;
}

export interface AuthSession {
  user: UserProfile;
  isDemoMode: boolean;
}
