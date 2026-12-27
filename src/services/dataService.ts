import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { dateToMonthKey, DEFAULT_TIMEZONE } from '../lib/date';
import { DEFAULT_CURRENCY_CODE, DEFAULT_CURRENCY_SYMBOL } from '../lib/currency';
import type {
  AuthSession,
  BalanceCheck,
  Category,
  ContributionType,
  Expense,
  Income,
  MonthlyBudget,
  OpeningBalance,
  SavingsContribution,
  SavingsGoal,
  UserPreferences,
  UserProfile,
} from '../types/finance';

// ============================================================================
// LOCAL DEMO STORAGE (Used only when Supabase env vars are not configured)
// Mirrors Supabase RLS isolation per userId in localStorage/memory.
// ============================================================================

interface LocalStore {
  users: Array<{
    id: string;
    email: string;
    passwordHash: string;
    displayName: string;
    createdAt: string;
    updatedAt: string;
  }>;
  currentSessionUserId: string | null;
  preferences: UserPreferences[];
  monthlyBudgets: MonthlyBudget[];
  categories: Category[];
  expenses: Expense[];
  income: Income[];
  savingsGoals: SavingsGoal[];
  savingsContributions: SavingsContribution[];
  openingBalances: OpeningBalance[];
  balanceChecks: BalanceCheck[];
}

const LOCAL_STORAGE_KEY = 'mybudget_local_db_v1';

const memoryFallback: { store: LocalStore | null } = { store: null };

function emptyStore(): LocalStore {
  return {
    users: [],
    currentSessionUserId: null,
    preferences: [],
    monthlyBudgets: [],
    categories: [],
    expenses: [],
    income: [],
    savingsGoals: [],
    savingsContributions: [],
    openingBalances: [],
    balanceChecks: [],
  };
}

function readLocalStore(): LocalStore {
  if (typeof window === 'undefined' || !window.localStorage) {
    if (!memoryFallback.store) memoryFallback.store = emptyStore();
    return memoryFallback.store;
  }
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return emptyStore();
    return { ...emptyStore(), ...JSON.parse(raw) };
  } catch {
    return emptyStore();
  }
}

function writeLocalStore(store: LocalStore): void {
  if (typeof window === 'undefined' || !window.localStorage) {
    memoryFallback.store = store;
    return;
  }
  window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(store));
}

function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function nowIso(): string {
  return new Date().toISOString();
}

function simpleHash(input: string): string {
  // Deterministic local-only hash for demo auth; Supabase handles real bcrypt/argon2 in production.
  let h = 0;
  for (let i = 0; i < input.length; i++) {
    h = (Math.imul(31, h) + input.charCodeAt(i)) | 0;
  }
  return `h_${h}`;
}

function requireLocalUserId(): string {
  const store = readLocalStore();
  if (!store.currentSessionUserId) {
    throw new Error('Authentication required. Please sign in.');
  }
  return store.currentSessionUserId;
}

async function requireSupabaseUserId(): Promise<string> {
  if (!supabase) throw new Error('Supabase client is not initialized.');
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) {
    throw new Error('Authentication required. Please sign in.');
  }
  return data.user.id;
}

// ============================================================================
// AUTHENTICATION SERVICE
// ============================================================================

export async function getSession(): Promise<AuthSession | null> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.auth.getSession();
    if (error || !data.session?.user) return null;
    const user = data.session.user;
    let profile: UserProfile | null = null;
    try {
      profile = await getProfile(user.id);
    } catch {
      // Fall back to auth user metadata if profile fetch fails
    }
    return {
      user: profile ?? {
        id: user.id,
        email: user.email ?? '',
        displayName:
          (user.user_metadata?.display_name as string) ||
          (user.email ? user.email.split('@')[0] : 'User'),
        createdAt: user.created_at,
        updatedAt: user.created_at,
      },
      isDemoMode: false,
    };
  }

  const store = readLocalStore();
  if (!store.currentSessionUserId) return null;
  const user = store.users.find((u) => u.id === store.currentSessionUserId);
  if (!user) return null;
  return {
    user: {
      id: user.id,
      email: user.email,
      displayName: user.displayName,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    },
    isDemoMode: true,
  };
}

export async function signUp(params: {
  email: string;
  password: string;
  displayName: string;
}): Promise<AuthSession> {
  const email = params.email.trim().toLowerCase();
  const displayName = params.displayName.trim() || email.split('@')[0];

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.auth.signUp({
      email,
      password: params.password,
      options: { data: { display_name: displayName } },
    });
    if (error) throw new Error(error.message);
    if (!data.user) throw new Error('Registration failed. Please try again.');
    if (!data.session) {
      throw new Error('Check your email to confirm your account before signing in.');
    }
    return {
      user: {
        id: data.user.id,
        email: data.user.email ?? email,
        displayName,
        createdAt: data.user.created_at,
        updatedAt: data.user.created_at,
      },
      isDemoMode: false,
    };
  }

  const store = readLocalStore();
  if (store.users.some((u) => u.email === email)) {
    throw new Error('An account with this email already exists.');
  }

  const id = generateId();
  const ts = nowIso();
  store.users.push({
    id,
    email,
    passwordHash: simpleHash(params.password),
    displayName,
    createdAt: ts,
    updatedAt: ts,
  });
  store.preferences.push({
    id: generateId(),
    userId: id,
    currencyCode: DEFAULT_CURRENCY_CODE,
    currencySymbol: DEFAULT_CURRENCY_SYMBOL,
    timezone: DEFAULT_TIMEZONE,
    theme: 'light',
    notify80Percent: true,
    notify100Percent: true,
    notifyOverspending: true,
    defaultMonthlyBudgetMinor: 0,
    createdAt: ts,
    updatedAt: ts,
  });
  store.currentSessionUserId = id;
  writeLocalStore(store);

  return {
    user: { id, email, displayName, createdAt: ts, updatedAt: ts },
    isDemoMode: true,
  };
}

export async function signIn(params: { email: string; password: string }): Promise<AuthSession> {
  const email = params.email.trim().toLowerCase();

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password: params.password,
    });
    if (error) throw new Error(error.message);
    if (!data.user) throw new Error('Login failed.');
    const profile = await getProfile(data.user.id);
    return {
      user: profile ?? {
        id: data.user.id,
        email: data.user.email ?? email,
        displayName:
          (data.user.user_metadata?.display_name as string) || email.split('@')[0],
        createdAt: data.user.created_at,
        updatedAt: data.user.created_at,
      },
      isDemoMode: false,
    };
  }

  const store = readLocalStore();
  const user = store.users.find((u) => u.email === email);
  if (!user || user.passwordHash !== simpleHash(params.password)) {
    throw new Error('Invalid email or password.');
  }
  store.currentSessionUserId = user.id;
  writeLocalStore(store);

  return {
    user: {
      id: user.id,
      email: user.email,
      displayName: user.displayName,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    },
    isDemoMode: true,
  };
}

export async function signOut(): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.auth.signOut();
    if (error) throw new Error(error.message);
    return;
  }
  const store = readLocalStore();
  store.currentSessionUserId = null;
  writeLocalStore(store);
}

export async function resetPassword(email: string): Promise<string> {
  const cleanEmail = email.trim().toLowerCase();
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) throw new Error(error.message);
    return 'Password reset link sent to your email.';
  }
  const store = readLocalStore();
  const exists = store.users.some((u) => u.email === cleanEmail);
  if (!exists) {
    throw new Error('No account found with that email address.');
  }
  return 'In Local Demo Mode, password reset instructions have been simulated for your email.';
}

export async function updatePassword(newPassword: string): Promise<void> {
  if (newPassword.length < 6) {
    throw new Error('Password must be at least 6 characters.');
  }
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) throw new Error(error.message);
    return;
  }
  const userId = requireLocalUserId();
  const store = readLocalStore();
  const user = store.users.find((u) => u.id === userId);
  if (!user) throw new Error('User not found.');
  user.passwordHash = simpleHash(newPassword);
  user.updatedAt = nowIso();
  writeLocalStore(store);
}

// ============================================================================
// PROFILE & PREFERENCES
// ============================================================================

export async function getProfile(userId?: string): Promise<UserProfile | null> {
  if (isSupabaseConfigured && supabase) {
    const uid = userId ?? (await requireSupabaseUserId());
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', uid)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) return null;
    return {
      id: data.id,
      email: data.email,
      displayName: data.display_name,
      avatarUrl: data.avatar_url,
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    };
  }
  const uid = userId ?? requireLocalUserId();
  const store = readLocalStore();
  const user = store.users.find((u) => u.id === uid);
  if (!user) return null;
  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

export async function updateProfile(displayName: string): Promise<UserProfile> {
  const cleanName = displayName.trim();
  if (!cleanName) throw new Error('Display name cannot be empty.');

  if (isSupabaseConfigured && supabase) {
    const uid = await requireSupabaseUserId();
    const { data, error } = await supabase
      .from('profiles')
      .update({ display_name: cleanName })
      .eq('id', uid)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return {
      id: data.id,
      email: data.email,
      displayName: data.display_name,
      avatarUrl: data.avatar_url,
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    };
  }

  const uid = requireLocalUserId();
  const store = readLocalStore();
  const user = store.users.find((u) => u.id === uid);
  if (!user) throw new Error('Profile not found.');
  user.displayName = cleanName;
  user.updatedAt = nowIso();
  writeLocalStore(store);
  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

export async function getPreferences(): Promise<UserPreferences> {
  if (isSupabaseConfigured && supabase) {
    const uid = await requireSupabaseUserId();
    const { data, error } = await supabase
      .from('user_preferences')
      .select('*')
      .eq('user_id', uid)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (data) {
      return {
        id: data.id,
        userId: data.user_id,
        currencyCode: data.currency_code,
        currencySymbol: data.currency_symbol,
        timezone: data.timezone,
        theme: data.theme,
        notify80Percent: data.notify_80_percent,
        notify100Percent: data.notify_100_percent,
        notifyOverspending: data.notify_overspending,
        defaultMonthlyBudgetMinor: Number(data.default_monthly_budget_minor),
        createdAt: data.created_at,
        updatedAt: data.updated_at,
      };
    }
  }

  const uid = requireLocalUserId();
  const store = readLocalStore();
  let prefs = store.preferences.find((p) => p.userId === uid);
  if (!prefs) {
    const ts = nowIso();
    prefs = {
      id: generateId(),
      userId: uid,
      currencyCode: DEFAULT_CURRENCY_CODE,
      currencySymbol: DEFAULT_CURRENCY_SYMBOL,
      timezone: DEFAULT_TIMEZONE,
      theme: 'light',
      notify80Percent: true,
      notify100Percent: true,
      notifyOverspending: true,
      defaultMonthlyBudgetMinor: 0,
      createdAt: ts,
      updatedAt: ts,
    };
    store.preferences.push(prefs);
    writeLocalStore(store);
  }
  return prefs;
}

export async function updatePreferences(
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
): Promise<UserPreferences> {
  if (isSupabaseConfigured && supabase) {
    const uid = await requireSupabaseUserId();
    const dbPatch: Record<string, unknown> = {};
    if (patch.currencyCode !== undefined) dbPatch.currency_code = patch.currencyCode;
    if (patch.currencySymbol !== undefined) dbPatch.currency_symbol = patch.currencySymbol;
    if (patch.timezone !== undefined) dbPatch.timezone = patch.timezone;
    if (patch.theme !== undefined) dbPatch.theme = patch.theme;
    if (patch.notify80Percent !== undefined) dbPatch.notify_80_percent = patch.notify80Percent;
    if (patch.notify100Percent !== undefined) dbPatch.notify_100_percent = patch.notify100Percent;
    if (patch.notifyOverspending !== undefined) dbPatch.notify_overspending = patch.notifyOverspending;
    if (patch.defaultMonthlyBudgetMinor !== undefined) {
      dbPatch.default_monthly_budget_minor = patch.defaultMonthlyBudgetMinor;
    }

    const { data, error } = await supabase
      .from('user_preferences')
      .update(dbPatch)
      .eq('user_id', uid)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return {
      id: data.id,
      userId: data.user_id,
      currencyCode: data.currency_code,
      currencySymbol: data.currency_symbol,
      timezone: data.timezone,
      theme: data.theme,
      notify80Percent: data.notify_80_percent,
      notify100Percent: data.notify_100_percent,
      notifyOverspending: data.notify_overspending,
      defaultMonthlyBudgetMinor: Number(data.default_monthly_budget_minor),
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    };
  }

  const uid = requireLocalUserId();
  const store = readLocalStore();
  const idx = store.preferences.findIndex((p) => p.userId === uid);
  if (idx === -1) {
    const current = await getPreferences();
    const updated = { ...current, ...patch, updatedAt: nowIso() };
    const refreshed = readLocalStore();
    const i = refreshed.preferences.findIndex((p) => p.userId === uid);
    refreshed.preferences[i] = updated;
    writeLocalStore(refreshed);
    return updated;
  }
  store.preferences[idx] = { ...store.preferences[idx], ...patch, updatedAt: nowIso() };
  writeLocalStore(store);
  return store.preferences[idx];
}

// ============================================================================
// MONTHLY BUDGETS
// ============================================================================

export async function listMonthlyBudgets(): Promise<MonthlyBudget[]> {
  if (isSupabaseConfigured && supabase) {
    const uid = await requireSupabaseUserId();
    const { data, error } = await supabase
      .from('monthly_budgets')
      .select('*')
      .eq('user_id', uid)
      .order('month_key', { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []).map((row) => ({
      id: row.id,
      userId: row.user_id,
      monthKey: row.month_key,
      amountMinor: Number(row.amount_minor),
      notes: row.notes ?? '',
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }));
  }

  const uid = requireLocalUserId();
  const store = readLocalStore();
  return store.monthlyBudgets
    .filter((b) => b.userId === uid)
    .sort((a, b) => b.monthKey.localeCompare(a.monthKey));
}

export async function upsertMonthlyBudget(params: {
  monthKey: string;
  amountMinor: number;
  notes?: string;
}): Promise<MonthlyBudget> {
  if (params.amountMinor < 0) throw new Error('Monthly budget cannot be negative.');

  if (isSupabaseConfigured && supabase) {
    const uid = await requireSupabaseUserId();
    const { data, error } = await supabase
      .from('monthly_budgets')
      .upsert(
        {
          user_id: uid,
          month_key: params.monthKey,
          amount_minor: params.amountMinor,
          notes: params.notes ?? '',
        },
        { onConflict: 'user_id,month_key' }
      )
      .select()
      .single();
    if (error) throw new Error(error.message);
    return {
      id: data.id,
      userId: data.user_id,
      monthKey: data.month_key,
      amountMinor: Number(data.amount_minor),
      notes: data.notes ?? '',
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    };
  }

  const uid = requireLocalUserId();
  const store = readLocalStore();
  const ts = nowIso();
  const existingIdx = store.monthlyBudgets.findIndex(
    (b) => b.userId === uid && b.monthKey === params.monthKey
  );
  if (existingIdx >= 0) {
    store.monthlyBudgets[existingIdx] = {
      ...store.monthlyBudgets[existingIdx],
      amountMinor: params.amountMinor,
      notes: params.notes ?? store.monthlyBudgets[existingIdx].notes ?? '',
      updatedAt: ts,
    };
    writeLocalStore(store);
    return store.monthlyBudgets[existingIdx];
  }

  const created: MonthlyBudget = {
    id: generateId(),
    userId: uid,
    monthKey: params.monthKey,
    amountMinor: params.amountMinor,
    notes: params.notes ?? '',
    createdAt: ts,
    updatedAt: ts,
  };
  store.monthlyBudgets.push(created);
  writeLocalStore(store);
  return created;
}

// ============================================================================
// CATEGORIES (100% User-Controlled)
// ============================================================================

export async function listCategories(): Promise<Category[]> {
  if (isSupabaseConfigured && supabase) {
    const uid = await requireSupabaseUserId();
    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .eq('user_id', uid)
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true });
    if (error) throw new Error(error.message);
    return (data ?? []).map((row) => ({
      id: row.id,
      userId: row.user_id,
      name: row.name,
      icon: row.icon,
      budgetMinor: Number(row.budget_minor),
      isArchived: row.is_archived,
      sortOrder: row.sort_order,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }));
  }

  const uid = requireLocalUserId();
  const store = readLocalStore();
  return store.categories
    .filter((c) => c.userId === uid)
    .sort((a, b) => a.sortOrder - b.sortOrder || a.createdAt.localeCompare(b.createdAt));
}

export async function createCategory(params: {
  name: string;
  icon: string;
  budgetMinor: number;
}): Promise<Category> {
  const cleanName = params.name.trim();
  if (!cleanName) throw new Error('Category name is required.');
  if (params.budgetMinor < 0) throw new Error('Category budget cannot be negative.');

  if (isSupabaseConfigured && supabase) {
    const uid = await requireSupabaseUserId();
    const { data, error } = await supabase
      .from('categories')
      .insert({
        user_id: uid,
        name: cleanName,
        icon: params.icon || 'Tag',
        budget_minor: params.budgetMinor,
      })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return {
      id: data.id,
      userId: data.user_id,
      name: data.name,
      icon: data.icon,
      budgetMinor: Number(data.budget_minor),
      isArchived: data.is_archived,
      sortOrder: data.sort_order,
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    };
  }

  const uid = requireLocalUserId();
  const store = readLocalStore();
  const ts = nowIso();
  const created: Category = {
    id: generateId(),
    userId: uid,
    name: cleanName,
    icon: params.icon || 'Tag',
    budgetMinor: params.budgetMinor,
    isArchived: false,
    sortOrder: store.categories.filter((c) => c.userId === uid).length,
    createdAt: ts,
    updatedAt: ts,
  };
  store.categories.push(created);
  writeLocalStore(store);
  return created;
}

export async function updateCategory(
  id: string,
  patch: Partial<Pick<Category, 'name' | 'icon' | 'budgetMinor' | 'isArchived'>>
): Promise<Category> {
  if (patch.name !== undefined && !patch.name.trim()) {
    throw new Error('Category name cannot be empty.');
  }
  if (patch.budgetMinor !== undefined && patch.budgetMinor < 0) {
    throw new Error('Category budget cannot be negative.');
  }

  if (isSupabaseConfigured && supabase) {
    const uid = await requireSupabaseUserId();
    const dbPatch: Record<string, unknown> = {};
    if (patch.name !== undefined) dbPatch.name = patch.name.trim();
    if (patch.icon !== undefined) dbPatch.icon = patch.icon;
    if (patch.budgetMinor !== undefined) dbPatch.budget_minor = patch.budgetMinor;
    if (patch.isArchived !== undefined) dbPatch.is_archived = patch.isArchived;

    const { data, error } = await supabase
      .from('categories')
      .update(dbPatch)
      .eq('id', id)
      .eq('user_id', uid)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return {
      id: data.id,
      userId: data.user_id,
      name: data.name,
      icon: data.icon,
      budgetMinor: Number(data.budget_minor),
      isArchived: data.is_archived,
      sortOrder: data.sort_order,
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    };
  }

  const uid = requireLocalUserId();
  const store = readLocalStore();
  const idx = store.categories.findIndex((c) => c.id === id && c.userId === uid);
  if (idx === -1) throw new Error('Category not found.');
  store.categories[idx] = {
    ...store.categories[idx],
    ...patch,
    name: patch.name !== undefined ? patch.name.trim() : store.categories[idx].name,
    updatedAt: nowIso(),
  };
  writeLocalStore(store);
  return store.categories[idx];
}

export async function deleteCategory(params: {
  id: string;
  reassignToCategoryId?: string | null;
}): Promise<void> {
  const { id, reassignToCategoryId = null } = params;

  if (isSupabaseConfigured && supabase) {
    const uid = await requireSupabaseUserId();
    const { data: cat } = await supabase
      .from('categories')
      .select('name')
      .eq('id', id)
      .eq('user_id', uid)
      .single();

    if (reassignToCategoryId) {
      await supabase
        .from('expenses')
        .update({ category_id: reassignToCategoryId })
        .eq('category_id', id)
        .eq('user_id', uid);
    } else if (cat) {
      await supabase
        .from('expenses')
        .update({ category_id: null, category_name_snapshot: cat.name })
        .eq('category_id', id)
        .eq('user_id', uid);
    }

    const { error } = await supabase
      .from('categories')
      .delete()
      .eq('id', id)
      .eq('user_id', uid);
    if (error) throw new Error(error.message);
    return;
  }

  const uid = requireLocalUserId();
  const store = readLocalStore();
  const cat = store.categories.find((c) => c.id === id && c.userId === uid);
  if (!cat) throw new Error('Category not found.');

  store.expenses = store.expenses.map((exp) => {
    if (exp.userId === uid && exp.categoryId === id) {
      return {
        ...exp,
        categoryId: reassignToCategoryId ?? null,
        categoryNameSnapshot: reassignToCategoryId ? exp.categoryNameSnapshot : cat.name,
        updatedAt: nowIso(),
      };
    }
    return exp;
  });

  store.categories = store.categories.filter((c) => !(c.id === id && c.userId === uid));
  writeLocalStore(store);
}

// ============================================================================
// EXPENSES
// ============================================================================

export async function listExpenses(): Promise<Expense[]> {
  if (isSupabaseConfigured && supabase) {
    const uid = await requireSupabaseUserId();
    const { data, error } = await supabase
      .from('expenses')
      .select('*')
      .eq('user_id', uid)
      .order('expense_date', { ascending: false })
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []).map((row) => ({
      id: row.id,
      userId: row.user_id,
      categoryId: row.category_id,
      categoryNameSnapshot: row.category_name_snapshot ?? '',
      amountMinor: Number(row.amount_minor),
      expenseDate: row.expense_date,
      monthKey: row.month_key,
      description: row.description ?? '',
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }));
  }

  const uid = requireLocalUserId();
  const store = readLocalStore();
  return store.expenses
    .filter((e) => e.userId === uid)
    .sort((a, b) => b.expenseDate.localeCompare(a.expenseDate) || b.createdAt.localeCompare(a.createdAt));
}

export async function createExpense(params: {
  amountMinor: number;
  categoryId: string;
  expenseDate: string;
  description?: string;
}): Promise<Expense> {
  if (params.amountMinor <= 0) throw new Error('Expense amount must be greater than zero.');
  if (!params.categoryId) throw new Error('Please select a category.');

  const monthKey = dateToMonthKey(params.expenseDate);

  if (isSupabaseConfigured && supabase) {
    const uid = await requireSupabaseUserId();
    // Verify category ownership
    const { data: cat, error: catErr } = await supabase
      .from('categories')
      .select('id, name')
      .eq('id', params.categoryId)
      .eq('user_id', uid)
      .single();
    if (catErr || !cat) throw new Error('Selected category was not found.');

    const { data, error } = await supabase
      .from('expenses')
      .insert({
        user_id: uid,
        category_id: params.categoryId,
        category_name_snapshot: cat.name,
        amount_minor: params.amountMinor,
        expense_date: params.expenseDate,
        month_key: monthKey,
        description: (params.description ?? '').trim(),
      })
      .select()
      .single();
    if (error) throw new Error(error.message);

    await supabase.from('financial_transactions').insert({
      user_id: uid,
      transaction_type: 'expense',
      reference_id: data.id,
      amount_minor: params.amountMinor,
      direction: 'outflow',
      transaction_date: params.expenseDate,
      month_key: monthKey,
      description: (params.description ?? '').trim() || cat.name,
    });

    return {
      id: data.id,
      userId: data.user_id,
      categoryId: data.category_id,
      categoryNameSnapshot: data.category_name_snapshot ?? '',
      amountMinor: Number(data.amount_minor),
      expenseDate: data.expense_date,
      monthKey: data.month_key,
      description: data.description ?? '',
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    };
  }

  const uid = requireLocalUserId();
  const store = readLocalStore();
  const cat = store.categories.find((c) => c.id === params.categoryId && c.userId === uid);
  if (!cat) throw new Error('Selected category was not found.');

  const ts = nowIso();
  const created: Expense = {
    id: generateId(),
    userId: uid,
    categoryId: params.categoryId,
    categoryNameSnapshot: cat.name,
    amountMinor: params.amountMinor,
    expenseDate: params.expenseDate,
    monthKey,
    description: (params.description ?? '').trim(),
    createdAt: ts,
    updatedAt: ts,
  };
  store.expenses.push(created);
  writeLocalStore(store);
  return created;
}

export async function updateExpense(
  id: string,
  patch: Partial<{
    amountMinor: number;
    categoryId: string;
    expenseDate: string;
    description: string;
  }>
): Promise<Expense> {
  if (patch.amountMinor !== undefined && patch.amountMinor <= 0) {
    throw new Error('Expense amount must be greater than zero.');
  }

  if (isSupabaseConfigured && supabase) {
    const uid = await requireSupabaseUserId();
    const dbPatch: Record<string, unknown> = {};
    if (patch.amountMinor !== undefined) dbPatch.amount_minor = patch.amountMinor;
    if (patch.categoryId !== undefined) {
      const { data: cat, error: catErr } = await supabase
        .from('categories')
        .select('id, name')
        .eq('id', patch.categoryId)
        .eq('user_id', uid)
        .single();
      if (catErr || !cat) throw new Error('Selected category was not found.');
      dbPatch.category_id = patch.categoryId;
      dbPatch.category_name_snapshot = cat.name;
    }
    if (patch.expenseDate !== undefined) {
      dbPatch.expense_date = patch.expenseDate;
      dbPatch.month_key = dateToMonthKey(patch.expenseDate);
    }
    if (patch.description !== undefined) dbPatch.description = patch.description.trim();

    const { data, error } = await supabase
      .from('expenses')
      .update(dbPatch)
      .eq('id', id)
      .eq('user_id', uid)
      .select()
      .single();
    if (error) throw new Error(error.message);

    await supabase
      .from('financial_transactions')
      .update({
        amount_minor: Number(data.amount_minor),
        transaction_date: data.expense_date,
        month_key: data.month_key,
        description: data.description || data.category_name_snapshot || 'Expense',
      })
      .eq('reference_id', id)
      .eq('user_id', uid);

    return {
      id: data.id,
      userId: data.user_id,
      categoryId: data.category_id,
      categoryNameSnapshot: data.category_name_snapshot ?? '',
      amountMinor: Number(data.amount_minor),
      expenseDate: data.expense_date,
      monthKey: data.month_key,
      description: data.description ?? '',
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    };
  }

  const uid = requireLocalUserId();
  const store = readLocalStore();
  const idx = store.expenses.findIndex((e) => e.id === id && e.userId === uid);
  if (idx === -1) throw new Error('Expense not found.');

  let catName = store.expenses[idx].categoryNameSnapshot;
  if (patch.categoryId) {
    const cat = store.categories.find((c) => c.id === patch.categoryId && c.userId === uid);
    if (!cat) throw new Error('Selected category was not found.');
    catName = cat.name;
  }

  const nextDate = patch.expenseDate ?? store.expenses[idx].expenseDate;
  store.expenses[idx] = {
    ...store.expenses[idx],
    ...patch,
    categoryNameSnapshot: catName,
    monthKey: dateToMonthKey(nextDate),
    description:
      patch.description !== undefined ? patch.description.trim() : store.expenses[idx].description,
    updatedAt: nowIso(),
  };
  writeLocalStore(store);
  return store.expenses[idx];
}

export async function deleteExpense(id: string): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const uid = await requireSupabaseUserId();
    await supabase
      .from('financial_transactions')
      .delete()
      .eq('reference_id', id)
      .eq('user_id', uid);
    const { error } = await supabase.from('expenses').delete().eq('id', id).eq('user_id', uid);
    if (error) throw new Error(error.message);
    return;
  }

  const uid = requireLocalUserId();
  const store = readLocalStore();
  store.expenses = store.expenses.filter((e) => !(e.id === id && e.userId === uid));
  writeLocalStore(store);
}

// ============================================================================
// INCOME
// ============================================================================

export async function listIncome(): Promise<Income[]> {
  if (isSupabaseConfigured && supabase) {
    const uid = await requireSupabaseUserId();
    const { data, error } = await supabase
      .from('income')
      .select('*')
      .eq('user_id', uid)
      .order('income_date', { ascending: false })
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []).map((row) => ({
      id: row.id,
      userId: row.user_id,
      amountMinor: Number(row.amount_minor),
      incomeDate: row.income_date,
      monthKey: row.month_key,
      source: row.source,
      description: row.description ?? '',
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }));
  }

  const uid = requireLocalUserId();
  const store = readLocalStore();
  return store.income
    .filter((i) => i.userId === uid)
    .sort((a, b) => b.incomeDate.localeCompare(a.incomeDate) || b.createdAt.localeCompare(a.createdAt));
}

export async function createIncome(params: {
  amountMinor: number;
  incomeDate: string;
  source: string;
  description?: string;
}): Promise<Income> {
  if (params.amountMinor <= 0) throw new Error('Income amount must be greater than zero.');
  const cleanSource = params.source.trim() || 'Income';
  const monthKey = dateToMonthKey(params.incomeDate);

  if (isSupabaseConfigured && supabase) {
    const uid = await requireSupabaseUserId();
    const { data, error } = await supabase
      .from('income')
      .insert({
        user_id: uid,
        amount_minor: params.amountMinor,
        income_date: params.incomeDate,
        month_key: monthKey,
        source: cleanSource,
        description: (params.description ?? '').trim(),
      })
      .select()
      .single();
    if (error) throw new Error(error.message);

    await supabase.from('financial_transactions').insert({
      user_id: uid,
      transaction_type: 'income',
      reference_id: data.id,
      amount_minor: params.amountMinor,
      direction: 'inflow',
      transaction_date: params.incomeDate,
      month_key: monthKey,
      description: (params.description ?? '').trim() || cleanSource,
    });

    return {
      id: data.id,
      userId: data.user_id,
      amountMinor: Number(data.amount_minor),
      incomeDate: data.income_date,
      monthKey: data.month_key,
      source: data.source,
      description: data.description ?? '',
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    };
  }

  const uid = requireLocalUserId();
  const store = readLocalStore();
  const ts = nowIso();
  const created: Income = {
    id: generateId(),
    userId: uid,
    amountMinor: params.amountMinor,
    incomeDate: params.incomeDate,
    monthKey,
    source: cleanSource,
    description: (params.description ?? '').trim(),
    createdAt: ts,
    updatedAt: ts,
  };
  store.income.push(created);
  writeLocalStore(store);
  return created;
}

export async function updateIncome(
  id: string,
  patch: Partial<{ amountMinor: number; incomeDate: string; source: string; description: string }>
): Promise<Income> {
  if (patch.amountMinor !== undefined && patch.amountMinor <= 0) {
    throw new Error('Income amount must be greater than zero.');
  }

  if (isSupabaseConfigured && supabase) {
    const uid = await requireSupabaseUserId();
    const dbPatch: Record<string, unknown> = {};
    if (patch.amountMinor !== undefined) dbPatch.amount_minor = patch.amountMinor;
    if (patch.incomeDate !== undefined) {
      dbPatch.income_date = patch.incomeDate;
      dbPatch.month_key = dateToMonthKey(patch.incomeDate);
    }
    if (patch.source !== undefined) dbPatch.source = patch.source.trim() || 'Income';
    if (patch.description !== undefined) dbPatch.description = patch.description.trim();

    const { data, error } = await supabase
      .from('income')
      .update(dbPatch)
      .eq('id', id)
      .eq('user_id', uid)
      .select()
      .single();
    if (error) throw new Error(error.message);

    await supabase
      .from('financial_transactions')
      .update({
        amount_minor: Number(data.amount_minor),
        transaction_date: data.income_date,
        month_key: data.month_key,
        description: data.description || data.source,
      })
      .eq('reference_id', id)
      .eq('user_id', uid);

    return {
      id: data.id,
      userId: data.user_id,
      amountMinor: Number(data.amount_minor),
      incomeDate: data.income_date,
      monthKey: data.month_key,
      source: data.source,
      description: data.description ?? '',
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    };
  }

  const uid = requireLocalUserId();
  const store = readLocalStore();
  const idx = store.income.findIndex((i) => i.id === id && i.userId === uid);
  if (idx === -1) throw new Error('Income record not found.');
  const nextDate = patch.incomeDate ?? store.income[idx].incomeDate;
  store.income[idx] = {
    ...store.income[idx],
    ...patch,
    source: patch.source !== undefined ? patch.source.trim() || 'Income' : store.income[idx].source,
    description:
      patch.description !== undefined ? patch.description.trim() : store.income[idx].description,
    monthKey: dateToMonthKey(nextDate),
    updatedAt: nowIso(),
  };
  writeLocalStore(store);
  return store.income[idx];
}

export async function deleteIncome(id: string): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const uid = await requireSupabaseUserId();
    await supabase
      .from('financial_transactions')
      .delete()
      .eq('reference_id', id)
      .eq('user_id', uid);
    const { error } = await supabase.from('income').delete().eq('id', id).eq('user_id', uid);
    if (error) throw new Error(error.message);
    return;
  }

  const uid = requireLocalUserId();
  const store = readLocalStore();
  store.income = store.income.filter((i) => !(i.id === id && i.userId === uid));
  writeLocalStore(store);
}

// ============================================================================
// SAVINGS GOALS & CONTRIBUTIONS
// ============================================================================

export async function listSavingsGoals(): Promise<SavingsGoal[]> {
  if (isSupabaseConfigured && supabase) {
    const uid = await requireSupabaseUserId();
    const { data, error } = await supabase
      .from('savings_goals')
      .select('*')
      .eq('user_id', uid)
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []).map((row) => ({
      id: row.id,
      userId: row.user_id,
      name: row.name,
      targetMinor: Number(row.target_minor),
      targetDate: row.target_date,
      isArchived: row.is_archived,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }));
  }

  const uid = requireLocalUserId();
  const store = readLocalStore();
  return store.savingsGoals
    .filter((g) => g.userId === uid)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function createSavingsGoal(params: {
  name: string;
  targetMinor: number;
  targetDate?: string | null;
}): Promise<SavingsGoal> {
  const cleanName = params.name.trim();
  if (!cleanName) throw new Error('Goal name is required.');
  if (params.targetMinor <= 0) throw new Error('Target amount must be greater than zero.');

  if (isSupabaseConfigured && supabase) {
    const uid = await requireSupabaseUserId();
    const { data, error } = await supabase
      .from('savings_goals')
      .insert({
        user_id: uid,
        name: cleanName,
        target_minor: params.targetMinor,
        target_date: params.targetDate || null,
      })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return {
      id: data.id,
      userId: data.user_id,
      name: data.name,
      targetMinor: Number(data.target_minor),
      targetDate: data.target_date,
      isArchived: data.is_archived,
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    };
  }

  const uid = requireLocalUserId();
  const store = readLocalStore();
  const ts = nowIso();
  const created: SavingsGoal = {
    id: generateId(),
    userId: uid,
    name: cleanName,
    targetMinor: params.targetMinor,
    targetDate: params.targetDate || null,
    isArchived: false,
    createdAt: ts,
    updatedAt: ts,
  };
  store.savingsGoals.push(created);
  writeLocalStore(store);
  return created;
}

export async function updateSavingsGoal(
  id: string,
  patch: Partial<Pick<SavingsGoal, 'name' | 'targetMinor' | 'targetDate' | 'isArchived'>>
): Promise<SavingsGoal> {
  if (patch.name !== undefined && !patch.name.trim()) {
    throw new Error('Goal name cannot be empty.');
  }
  if (patch.targetMinor !== undefined && patch.targetMinor <= 0) {
    throw new Error('Target amount must be greater than zero.');
  }

  if (isSupabaseConfigured && supabase) {
    const uid = await requireSupabaseUserId();
    const dbPatch: Record<string, unknown> = {};
    if (patch.name !== undefined) dbPatch.name = patch.name.trim();
    if (patch.targetMinor !== undefined) dbPatch.target_minor = patch.targetMinor;
    if (patch.targetDate !== undefined) dbPatch.target_date = patch.targetDate || null;
    if (patch.isArchived !== undefined) dbPatch.is_archived = patch.isArchived;

    const { data, error } = await supabase
      .from('savings_goals')
      .update(dbPatch)
      .eq('id', id)
      .eq('user_id', uid)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return {
      id: data.id,
      userId: data.user_id,
      name: data.name,
      targetMinor: Number(data.target_minor),
      targetDate: data.target_date,
      isArchived: data.is_archived,
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    };
  }

  const uid = requireLocalUserId();
  const store = readLocalStore();
  const idx = store.savingsGoals.findIndex((g) => g.id === id && g.userId === uid);
  if (idx === -1) throw new Error('Savings goal not found.');
  store.savingsGoals[idx] = {
    ...store.savingsGoals[idx],
    ...patch,
    name: patch.name !== undefined ? patch.name.trim() : store.savingsGoals[idx].name,
    updatedAt: nowIso(),
  };
  writeLocalStore(store);
  return store.savingsGoals[idx];
}

export async function deleteSavingsGoal(id: string): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const uid = await requireSupabaseUserId();
    const { error } = await supabase
      .from('savings_goals')
      .delete()
      .eq('id', id)
      .eq('user_id', uid);
    if (error) throw new Error(error.message);
    return;
  }

  const uid = requireLocalUserId();
  const store = readLocalStore();
  store.savingsGoals = store.savingsGoals.filter((g) => !(g.id === id && g.userId === uid));
  store.savingsContributions = store.savingsContributions.filter(
    (c) => !(c.goalId === id && c.userId === uid)
  );
  writeLocalStore(store);
}

export async function listSavingsContributions(): Promise<SavingsContribution[]> {
  if (isSupabaseConfigured && supabase) {
    const uid = await requireSupabaseUserId();
    const { data, error } = await supabase
      .from('savings_contributions')
      .select('*')
      .eq('user_id', uid)
      .order('contribution_date', { ascending: false })
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []).map((row) => ({
      id: row.id,
      userId: row.user_id,
      goalId: row.goal_id,
      amountMinor: Number(row.amount_minor),
      contributionType: row.contribution_type as ContributionType,
      contributionDate: row.contribution_date,
      note: row.note ?? '',
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }));
  }

  const uid = requireLocalUserId();
  const store = readLocalStore();
  return store.savingsContributions
    .filter((c) => c.userId === uid)
    .sort((a, b) => b.contributionDate.localeCompare(a.contributionDate));
}

export async function createSavingsContribution(params: {
  goalId: string;
  amountMinor: number;
  contributionType: ContributionType;
  contributionDate: string;
  note?: string;
}): Promise<SavingsContribution> {
  if (params.amountMinor <= 0) throw new Error('Contribution amount must be greater than zero.');

  if (isSupabaseConfigured && supabase) {
    const uid = await requireSupabaseUserId();
    const { data, error } = await supabase
      .from('savings_contributions')
      .insert({
        user_id: uid,
        goal_id: params.goalId,
        amount_minor: params.amountMinor,
        contribution_type: params.contributionType,
        contribution_date: params.contributionDate,
        note: (params.note ?? '').trim(),
      })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return {
      id: data.id,
      userId: data.user_id,
      goalId: data.goal_id,
      amountMinor: Number(data.amount_minor),
      contributionType: data.contribution_type as ContributionType,
      contributionDate: data.contribution_date,
      note: data.note ?? '',
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    };
  }

  const uid = requireLocalUserId();
  const store = readLocalStore();
  const goalExists = store.savingsGoals.some((g) => g.id === params.goalId && g.userId === uid);
  if (!goalExists) throw new Error('Savings goal not found.');

  const ts = nowIso();
  const created: SavingsContribution = {
    id: generateId(),
    userId: uid,
    goalId: params.goalId,
    amountMinor: params.amountMinor,
    contributionType: params.contributionType,
    contributionDate: params.contributionDate,
    note: (params.note ?? '').trim(),
    createdAt: ts,
    updatedAt: ts,
  };
  store.savingsContributions.push(created);
  writeLocalStore(store);
  return created;
}

export async function deleteSavingsContribution(id: string): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const uid = await requireSupabaseUserId();
    const { error } = await supabase
      .from('savings_contributions')
      .delete()
      .eq('id', id)
      .eq('user_id', uid);
    if (error) throw new Error(error.message);
    return;
  }

  const uid = requireLocalUserId();
  const store = readLocalStore();
  store.savingsContributions = store.savingsContributions.filter(
    (c) => !(c.id === id && c.userId === uid)
  );
  writeLocalStore(store);
}

// ============================================================================
// MONEY CHECK: OPENING BALANCE & BALANCE CHECKS
// ============================================================================

export async function getOpeningBalance(): Promise<OpeningBalance | null> {
  if (isSupabaseConfigured && supabase) {
    const uid = await requireSupabaseUserId();
    const { data, error } = await supabase
      .from('opening_balances')
      .select('*')
      .eq('user_id', uid)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) return null;
    return {
      id: data.id,
      userId: data.user_id,
      amountMinor: Number(data.amount_minor),
      effectiveDate: data.effective_date,
      note: data.note ?? '',
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    };
  }

  const uid = requireLocalUserId();
  const store = readLocalStore();
  return store.openingBalances.find((o) => o.userId === uid) ?? null;
}

export async function upsertOpeningBalance(params: {
  amountMinor: number;
  effectiveDate: string;
  note?: string;
}): Promise<OpeningBalance> {
  if (isSupabaseConfigured && supabase) {
    const uid = await requireSupabaseUserId();
    const { data, error } = await supabase
      .from('opening_balances')
      .upsert(
        {
          user_id: uid,
          amount_minor: params.amountMinor,
          effective_date: params.effectiveDate,
          note: (params.note ?? 'Opening balance').trim(),
        },
        { onConflict: 'user_id' }
      )
      .select()
      .single();
    if (error) throw new Error(error.message);
    return {
      id: data.id,
      userId: data.user_id,
      amountMinor: Number(data.amount_minor),
      effectiveDate: data.effective_date,
      note: data.note ?? '',
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    };
  }

  const uid = requireLocalUserId();
  const store = readLocalStore();
  const ts = nowIso();
  const idx = store.openingBalances.findIndex((o) => o.userId === uid);
  if (idx >= 0) {
    store.openingBalances[idx] = {
      ...store.openingBalances[idx],
      amountMinor: params.amountMinor,
      effectiveDate: params.effectiveDate,
      note: (params.note ?? 'Opening balance').trim(),
      updatedAt: ts,
    };
    writeLocalStore(store);
    return store.openingBalances[idx];
  }

  const created: OpeningBalance = {
    id: generateId(),
    userId: uid,
    amountMinor: params.amountMinor,
    effectiveDate: params.effectiveDate,
    note: (params.note ?? 'Opening balance').trim(),
    createdAt: ts,
    updatedAt: ts,
  };
  store.openingBalances.push(created);
  writeLocalStore(store);
  return created;
}

export async function listBalanceChecks(): Promise<BalanceCheck[]> {
  if (isSupabaseConfigured && supabase) {
    const uid = await requireSupabaseUserId();
    const { data, error } = await supabase
      .from('balance_checks')
      .select('*')
      .eq('user_id', uid)
      .order('check_date', { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []).map((row) => ({
      id: row.id,
      userId: row.user_id,
      expectedMinor: Number(row.expected_minor),
      actualMinor: Number(row.actual_minor),
      differenceMinor: Number(row.difference_minor),
      checkDate: row.check_date,
      note: row.note ?? '',
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }));
  }

  const uid = requireLocalUserId();
  const store = readLocalStore();
  return store.balanceChecks
    .filter((b) => b.userId === uid)
    .sort((a, b) => b.checkDate.localeCompare(a.checkDate));
}

export async function createBalanceCheck(params: {
  expectedMinor: number;
  actualMinor: number;
  note?: string;
}): Promise<BalanceCheck> {
  const differenceMinor = params.actualMinor - params.expectedMinor;
  const checkDate = nowIso();

  if (isSupabaseConfigured && supabase) {
    const uid = await requireSupabaseUserId();
    const { data, error } = await supabase
      .from('balance_checks')
      .insert({
        user_id: uid,
        expected_minor: params.expectedMinor,
        actual_minor: params.actualMinor,
        difference_minor: differenceMinor,
        check_date: checkDate,
        note: (params.note ?? '').trim(),
      })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return {
      id: data.id,
      userId: data.user_id,
      expectedMinor: Number(data.expected_minor),
      actualMinor: Number(data.actual_minor),
      differenceMinor: Number(data.difference_minor),
      checkDate: data.check_date,
      note: data.note ?? '',
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    };
  }

  const uid = requireLocalUserId();
  const store = readLocalStore();
  const created: BalanceCheck = {
    id: generateId(),
    userId: uid,
    expectedMinor: params.expectedMinor,
    actualMinor: params.actualMinor,
    differenceMinor,
    checkDate,
    note: (params.note ?? '').trim(),
    createdAt: checkDate,
    updatedAt: checkDate,
  };
  store.balanceChecks.push(created);
  writeLocalStore(store);
  return created;
}

export async function deleteBalanceCheck(id: string): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const uid = await requireSupabaseUserId();
    const { error } = await supabase
      .from('balance_checks')
      .delete()
      .eq('id', id)
      .eq('user_id', uid);
    if (error) throw new Error(error.message);
    return;
  }

  const uid = requireLocalUserId();
  const store = readLocalStore();
  store.balanceChecks = store.balanceChecks.filter((b) => !(b.id === id && b.userId === uid));
  writeLocalStore(store);
}

export function clearLocalDemoStoreForTests(): void {
  memoryFallback.store = emptyStore();
  if (typeof window !== 'undefined' && window.localStorage) {
    window.localStorage.removeItem(LOCAL_STORAGE_KEY);
  }
}
