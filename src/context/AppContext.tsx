import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  calculateBalanceReconciliation,
  calculateMonthlySummary,
} from '../lib/calculations';
import { getCurrentMonthKey, DEFAULT_TIMEZONE } from '../lib/date';
import { DEFAULT_CURRENCY_SYMBOL } from '../lib/currency';
import * as dataService from '../services/dataService';
import type {
  AuthSession,
  BalanceCheck,
  BalanceReconciliationSummary,
  Category,
  ContributionType,
  Expense,
  Income,
  MonthlyBudget,
  MonthlySummary,
  OpeningBalance,
  SavingsContribution,
  SavingsGoal,
  UserPreferences,
} from '../types/finance';
import type { ToastItem } from '../components/ui/ToastContainer';

export type NavRoute =
  | 'home'
  | 'expenses'
  | 'categories'
  | 'savings'
  | 'more'
  | 'reports'
  | 'history'
  | 'money-check'
  | 'settings'
  | 'profile'
  | 'help';

interface AppContextValue {
  session: AuthSession | null;
  loadingAuth: boolean;
  loadingData: boolean;
  activeRoute: NavRoute;
  setActiveRoute: (route: NavRoute) => void;
  selectedMonth: string;
  setSelectedMonth: (monthKey: string) => void;

  preferences: UserPreferences | null;
  monthlyBudgets: MonthlyBudget[];
  categories: Category[];
  expenses: Expense[];
  income: Income[];
  savingsGoals: SavingsGoal[];
  savingsContributions: SavingsContribution[];
  openingBalance: OpeningBalance | null;
  balanceChecks: BalanceCheck[];

  monthlySummary: MonthlySummary;
  reconciliationSummary: BalanceReconciliationSummary;
  currencySymbol: string;
  timezone: string;

  toasts: ToastItem[];
  showToast: (type: ToastItem['type'], message: string) => void;
  dismissToast: (id: string) => void;

  // Quick modals
  addExpenseOpen: boolean;
  setAddExpenseOpen: (open: boolean) => void;
  addIncomeOpen: boolean;
  setAddIncomeOpen: (open: boolean) => void;
  manageBudgetOpen: boolean;
  setManageBudgetOpen: (open: boolean) => void;

  // Auth actions
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, displayName: string) => Promise<void>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<string>;
  refreshAllData: () => Promise<void>;

  // CRUD actions
  saveMonthlyBudget: (monthKey: string, amountMinor: number, notes?: string) => Promise<void>;
  addCategory: (params: { name: string; icon: string; budgetMinor: number }) => Promise<Category>;
  editCategory: (
    id: string,
    patch: Partial<Pick<Category, 'name' | 'icon' | 'budgetMinor' | 'isArchived'>>
  ) => Promise<void>;
  removeCategory: (id: string, reassignToCategoryId?: string | null) => Promise<void>;

  addExpense: (params: {
    amountMinor: number;
    categoryId: string;
    expenseDate: string;
    description?: string;
  }) => Promise<void>;
  editExpense: (
    id: string,
    patch: Partial<{ amountMinor: number; categoryId: string; expenseDate: string; description: string }>
  ) => Promise<void>;
  removeExpense: (id: string) => Promise<void>;

  addIncome: (params: {
    amountMinor: number;
    incomeDate: string;
    source: string;
    description?: string;
  }) => Promise<void>;
  editIncome: (
    id: string,
    patch: Partial<{ amountMinor: number; incomeDate: string; source: string; description: string }>
  ) => Promise<void>;
  removeIncome: (id: string) => Promise<void>;

  addSavingsGoal: (params: {
    name: string;
    targetMinor: number;
    targetDate?: string | null;
  }) => Promise<void>;
  editSavingsGoal: (
    id: string,
    patch: Partial<Pick<SavingsGoal, 'name' | 'targetMinor' | 'targetDate' | 'isArchived'>>
  ) => Promise<void>;
  removeSavingsGoal: (id: string) => Promise<void>;

  addSavingsContribution: (params: {
    goalId: string;
    amountMinor: number;
    contributionType: ContributionType;
    contributionDate: string;
    note?: string;
  }) => Promise<void>;
  removeSavingsContribution: (id: string) => Promise<void>;

  saveOpeningBalance: (params: {
    amountMinor: number;
    effectiveDate: string;
    note?: string;
  }) => Promise<void>;
  recordBalanceCheck: (params: {
    expectedMinor: number;
    actualMinor: number;
    note?: string;
  }) => Promise<void>;
  removeBalanceCheck: (id: string) => Promise<void>;

  updateProfileName: (displayName: string) => Promise<void>;
  savePreferences: (
    patch: Partial<
      Pick<
        UserPreferences,
        | 'currencyCode'
        | 'currencySymbol'
        | 'timezone'
        | 'theme'
        | 'notify80Percent'
        | 'notify100Percent'
        | 'notifyOverspending'
        | 'defaultMonthlyBudgetMinor'
      >
    >
  ) => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [loadingData, setLoadingData] = useState(false);

  const [activeRoute, setActiveRoute] = useState<NavRoute>('home');
  const [selectedMonth, setSelectedMonth] = useState<string>(() => getCurrentMonthKey(DEFAULT_TIMEZONE));

  const [preferences, setPreferences] = useState<UserPreferences | null>(null);
  const [monthlyBudgets, setMonthlyBudgets] = useState<MonthlyBudget[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [income, setIncome] = useState<Income[]>([]);
  const [savingsGoals, setSavingsGoals] = useState<SavingsGoal[]>([]);
  const [savingsContributions, setSavingsContributions] = useState<SavingsContribution[]>([]);
  const [openingBalance, setOpeningBalance] = useState<OpeningBalance | null>(null);
  const [balanceChecks, setBalanceChecks] = useState<BalanceCheck[]>([]);

  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const [addExpenseOpen, setAddExpenseOpen] = useState(false);
  const [addIncomeOpen, setAddIncomeOpen] = useState(false);
  const [manageBudgetOpen, setManageBudgetOpen] = useState(false);

  const showToast = useCallback((type: ToastItem['type'], message: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const clearFinancialState = useCallback(() => {
    setPreferences(null);
    setMonthlyBudgets([]);
    setCategories([]);
    setExpenses([]);
    setIncome([]);
    setSavingsGoals([]);
    setSavingsContributions([]);
    setOpeningBalance(null);
    setBalanceChecks([]);
  }, []);

  const refreshAllData = useCallback(async () => {
    setLoadingData(true);
    try {
      const [prefs, budgets, cats, exps, inc, goals, contribs, opening, checks] =
        await Promise.all([
          dataService.getPreferences(),
          dataService.listMonthlyBudgets(),
          dataService.listCategories(),
          dataService.listExpenses(),
          dataService.listIncome(),
          dataService.listSavingsGoals(),
          dataService.listSavingsContributions(),
          dataService.getOpeningBalance(),
          dataService.listBalanceChecks(),
        ]);
      setPreferences(prefs);
      setMonthlyBudgets(budgets);
      setCategories(cats);
      setExpenses(exps);
      setIncome(inc);
      setSavingsGoals(goals);
      setSavingsContributions(contribs);
      setOpeningBalance(opening);
      setBalanceChecks(checks);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to load financial data.');
    } finally {
      setLoadingData(false);
    }
  }, [showToast]);

  // Initial session check
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const current = await dataService.getSession();
        if (!mounted) return;
        setSession(current);
        if (current) {
          await refreshAllData();
        }
      } finally {
        if (mounted) setLoadingAuth(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [refreshAllData]);

  // Apply theme class to document root
  useEffect(() => {
    const isDark = preferences?.theme === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
  }, [preferences?.theme]);

  const currencySymbol = preferences?.currencySymbol || DEFAULT_CURRENCY_SYMBOL;
  const timezone = preferences?.timezone || DEFAULT_TIMEZONE;

  const monthlySummary = useMemo(
    () =>
      calculateMonthlySummary({
        monthKey: selectedMonth,
        monthlyBudgets,
        categories,
        expenses,
        income,
        currencySymbol,
        timezone,
        alertPrefs: preferences
          ? {
              notify80Percent: preferences.notify80Percent,
              notify100Percent: preferences.notify100Percent,
              notifyOverspending: preferences.notifyOverspending,
            }
          : undefined,
      }),
    [selectedMonth, monthlyBudgets, categories, expenses, income, currencySymbol, timezone, preferences]
  );

  const reconciliationSummary = useMemo(
    () =>
      calculateBalanceReconciliation({
        openingBalance,
        income,
        expenses,
        contributions: savingsContributions,
      }),
    [openingBalance, income, expenses, savingsContributions]
  );

  const handleSignIn = async (email: string, password: string) => {
    const nextSession = await dataService.signIn({ email, password });
    setSession(nextSession);
    setActiveRoute('home');
    await refreshAllData();
    showToast('success', `Welcome back, ${nextSession.user.displayName}!`);
  };

  const handleSignUp = async (email: string, password: string, displayName: string) => {
    const nextSession = await dataService.signUp({ email, password, displayName });
    setSession(nextSession);
    setActiveRoute('home');
    await refreshAllData();
    showToast('success', 'Your MyBudget account is ready.');
  };

  const handleSignOut = async () => {
    await dataService.signOut();
    setSession(null);
    clearFinancialState();
    document.documentElement.classList.remove('dark');
    showToast('info', 'You have signed out.');
  };

  const handleResetPassword = async (email: string) => {
    return dataService.resetPassword(email);
  };

  const saveMonthlyBudget = async (monthKey: string, amountMinor: number, notes?: string) => {
    const saved = await dataService.upsertMonthlyBudget({ monthKey, amountMinor, notes });
    setMonthlyBudgets((prev) => {
      const idx = prev.findIndex((b) => b.monthKey === monthKey);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = saved;
        return copy;
      }
      return [saved, ...prev];
    });
    showToast('success', 'Monthly budget saved.');
  };

  const addCategory = async (params: { name: string; icon: string; budgetMinor: number }) => {
    const created = await dataService.createCategory(params);
    setCategories((prev) => [...prev, created]);
    showToast('success', `Category "${created.name}" created.`);
    return created;
  };

  const editCategory = async (
    id: string,
    patch: Partial<Pick<Category, 'name' | 'icon' | 'budgetMinor' | 'isArchived'>>
  ) => {
    const updated = await dataService.updateCategory(id, patch);
    setCategories((prev) => prev.map((c) => (c.id === id ? updated : c)));
    showToast('success', 'Category updated.');
  };

  const removeCategory = async (id: string, reassignToCategoryId?: string | null) => {
    await dataService.deleteCategory({ id, reassignToCategoryId });
    setCategories((prev) => prev.filter((c) => c.id !== id));
    const refreshedExpenses = await dataService.listExpenses();
    setExpenses(refreshedExpenses);
    showToast('success', 'Category deleted.');
  };

  const addExpense = async (params: {
    amountMinor: number;
    categoryId: string;
    expenseDate: string;
    description?: string;
  }) => {
    const created = await dataService.createExpense(params);
    setExpenses((prev) => [created, ...prev]);
    showToast('success', 'Expense recorded.');
  };

  const editExpense = async (
    id: string,
    patch: Partial<{ amountMinor: number; categoryId: string; expenseDate: string; description: string }>
  ) => {
    const updated = await dataService.updateExpense(id, patch);
    setExpenses((prev) => prev.map((e) => (e.id === id ? updated : e)));
    showToast('success', 'Expense updated.');
  };

  const removeExpense = async (id: string) => {
    await dataService.deleteExpense(id);
    setExpenses((prev) => prev.filter((e) => e.id !== id));
    showToast('success', 'Expense deleted.');
  };

  const addIncome = async (params: {
    amountMinor: number;
    incomeDate: string;
    source: string;
    description?: string;
  }) => {
    const created = await dataService.createIncome(params);
    setIncome((prev) => [created, ...prev]);
    showToast('success', 'Income recorded.');
  };

  const editIncome = async (
    id: string,
    patch: Partial<{ amountMinor: number; incomeDate: string; source: string; description: string }>
  ) => {
    const updated = await dataService.updateIncome(id, patch);
    setIncome((prev) => prev.map((i) => (i.id === id ? updated : i)));
    showToast('success', 'Income updated.');
  };

  const removeIncome = async (id: string) => {
    await dataService.deleteIncome(id);
    setIncome((prev) => prev.filter((i) => i.id !== id));
    showToast('success', 'Income deleted.');
  };

  const addSavingsGoal = async (params: {
    name: string;
    targetMinor: number;
    targetDate?: string | null;
  }) => {
    const created = await dataService.createSavingsGoal(params);
    setSavingsGoals((prev) => [created, ...prev]);
    showToast('success', `Savings goal "${created.name}" created.`);
  };

  const editSavingsGoal = async (
    id: string,
    patch: Partial<Pick<SavingsGoal, 'name' | 'targetMinor' | 'targetDate' | 'isArchived'>>
  ) => {
    const updated = await dataService.updateSavingsGoal(id, patch);
    setSavingsGoals((prev) => prev.map((g) => (g.id === id ? updated : g)));
    showToast('success', 'Savings goal updated.');
  };

  const removeSavingsGoal = async (id: string) => {
    await dataService.deleteSavingsGoal(id);
    setSavingsGoals((prev) => prev.filter((g) => g.id !== id));
    setSavingsContributions((prev) => prev.filter((c) => c.goalId !== id));
    showToast('success', 'Savings goal deleted.');
  };

  const addSavingsContribution = async (params: {
    goalId: string;
    amountMinor: number;
    contributionType: ContributionType;
    contributionDate: string;
    note?: string;
  }) => {
    const created = await dataService.createSavingsContribution(params);
    setSavingsContributions((prev) => [created, ...prev]);
    showToast(
      'success',
      params.contributionType === 'withdrawal'
        ? 'Savings withdrawal recorded.'
        : 'Savings contribution added.'
    );
  };

  const removeSavingsContribution = async (id: string) => {
    await dataService.deleteSavingsContribution(id);
    setSavingsContributions((prev) => prev.filter((c) => c.id !== id));
    showToast('success', 'Contribution removed.');
  };

  const saveOpeningBalance = async (params: {
    amountMinor: number;
    effectiveDate: string;
    note?: string;
  }) => {
    const saved = await dataService.upsertOpeningBalance(params);
    setOpeningBalance(saved);
    showToast('success', 'Opening balance saved.');
  };

  const recordBalanceCheck = async (params: {
    expectedMinor: number;
    actualMinor: number;
    note?: string;
  }) => {
    const created = await dataService.createBalanceCheck(params);
    setBalanceChecks((prev) => [created, ...prev]);
    showToast('success', 'Balance check saved.');
  };

  const removeBalanceCheck = async (id: string) => {
    await dataService.deleteBalanceCheck(id);
    setBalanceChecks((prev) => prev.filter((b) => b.id !== id));
    showToast('success', 'Balance check deleted.');
  };

  const updateProfileName = async (displayName: string) => {
    const updated = await dataService.updateProfile(displayName);
    setSession((prev) => (prev ? { ...prev, user: updated } : null));
    showToast('success', 'Profile updated.');
  };

  const savePreferences = async (
    patch: Partial<
      Pick<
        UserPreferences,
        | 'currencyCode'
        | 'currencySymbol'
        | 'timezone'
        | 'theme'
        | 'notify80Percent'
        | 'notify100Percent'
        | 'notifyOverspending'
        | 'defaultMonthlyBudgetMinor'
      >
    >
  ) => {
    const updated = await dataService.updatePreferences(patch);
    setPreferences(updated);
    showToast('success', 'Preferences saved.');
  };

  return (
    <AppContext.Provider
      value={{
        session,
        loadingAuth,
        loadingData,
        activeRoute,
        setActiveRoute,
        selectedMonth,
        setSelectedMonth,
        preferences,
        monthlyBudgets,
        categories,
        expenses,
        income,
        savingsGoals,
        savingsContributions,
        openingBalance,
        balanceChecks,
        monthlySummary,
        reconciliationSummary,
        currencySymbol,
        timezone,
        toasts,
        showToast,
        dismissToast,
        addExpenseOpen,
        setAddExpenseOpen,
        addIncomeOpen,
        setAddIncomeOpen,
        manageBudgetOpen,
        setManageBudgetOpen,
        signIn: handleSignIn,
        signUp: handleSignUp,
        signOut: handleSignOut,
        resetPassword: handleResetPassword,
        refreshAllData,
        saveMonthlyBudget,
        addCategory,
        editCategory,
        removeCategory,
        addExpense,
        editExpense,
        removeExpense,
        addIncome,
        editIncome,
        removeIncome,
        addSavingsGoal,
        editSavingsGoal,
        removeSavingsGoal,
        addSavingsContribution,
        removeSavingsContribution,
        saveOpeningBalance,
        recordBalanceCheck,
        removeBalanceCheck,
        updateProfileName,
        savePreferences,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
