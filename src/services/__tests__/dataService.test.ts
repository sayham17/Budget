import { beforeEach, describe, expect, it } from 'vitest';
import {
  clearLocalDemoStoreForTests,
  createBalanceCheck,
  createCategory,
  createExpense,
  createIncome,
  createSavingsContribution,
  createSavingsGoal,
  deleteCategory,
  deleteExpense,
  getOpeningBalance,
  getSession,
  listBalanceChecks,
  listCategories,
  listExpenses,
  listIncome,
  listMonthlyBudgets,
  listSavingsContributions,
  listSavingsGoals,
  resetPassword,
  signIn,
  signOut,
  signUp,
  updateExpense,
  upsertMonthlyBudget,
  upsertOpeningBalance,
} from '../dataService';

describe('DataService Integration & User Isolation', () => {
  beforeEach(() => {
    clearLocalDemoStoreForTests();
  });

  it('supports registration, logout, login, password reset, and session persistence', async () => {
    const session = await signUp({
      email: 'alice@example.com',
      password: 'password123',
      displayName: 'Alice',
    });
    expect(session.user.email).toBe('alice@example.com');
    expect(session.user.displayName).toBe('Alice');

    await signOut();
    expect(await getSession()).toBeNull();

    await expect(
      signIn({ email: 'alice@example.com', password: 'wrong' })
    ).rejects.toThrow();

    const loggedIn = await signIn({
      email: 'alice@example.com',
      password: 'password123',
    });
    expect(loggedIn.user.displayName).toBe('Alice');

    const resetMsg = await resetPassword('alice@example.com');
    expect(resetMsg).toBeTruthy();
  });

  it('enforces strict user isolation across all financial tables', async () => {
    // User A
    await signUp({
      email: 'usera@example.com',
      password: 'password123',
      displayName: 'User A',
    });
    await upsertMonthlyBudget({ monthKey: '2026-12', amountMinor: 500000 });
    const catA = await createCategory({ name: 'Food', icon: 'Utensils', budgetMinor: 200000 });
    const expA = await createExpense({
      amountMinor: 50000,
      categoryId: catA.id,
      expenseDate: '2026-12-10',
      description: 'Lunch',
    });
    await createIncome({
      amountMinor: 1000000,
      incomeDate: '2026-12-01',
      source: 'Salary',
    });
    const goalA = await createSavingsGoal({ name: 'Laptop', targetMinor: 5000000 });
    await createSavingsContribution({
      goalId: goalA.id,
      amountMinor: 200000,
      contributionType: 'deposit',
      contributionDate: '2026-12-05',
    });
    await upsertOpeningBalance({ amountMinor: 300000, effectiveDate: '2026-12-01' });
    await createBalanceCheck({ expectedMinor: 1050000, actualMinor: 1000000 });

    await signOut();

    // User B
    await signUp({
      email: 'userb@example.com',
      password: 'password123',
      displayName: 'User B',
    });

    expect(await listMonthlyBudgets()).toHaveLength(0);
    expect(await listCategories()).toHaveLength(0);
    expect(await listExpenses()).toHaveLength(0);
    expect(await listIncome()).toHaveLength(0);
    expect(await listSavingsGoals()).toHaveLength(0);
    expect(await listSavingsContributions()).toHaveLength(0);
    expect(await getOpeningBalance()).toBeNull();
    expect(await listBalanceChecks()).toHaveLength(0);

    // User B cannot update or delete User A's expense
    await expect(updateExpense(expA.id, { amountMinor: 100 })).rejects.toThrow();
    await deleteExpense(expA.id); // should not affect User A

    await signOut();
    await signIn({ email: 'usera@example.com', password: 'password123' });
    expect(await listExpenses()).toHaveLength(1);
    expect((await listExpenses())[0].amountMinor).toBe(50000);
  });

  it('preserves historical expense integrity when deleting a category', async () => {
    await signUp({
      email: 'cattest@example.com',
      password: 'password123',
      displayName: 'Cat Test',
    });

    const cat1 = await createCategory({ name: 'Old Cat', icon: 'Tag', budgetMinor: 100000 });
    const cat2 = await createCategory({ name: 'New Cat', icon: 'Tag', budgetMinor: 100000 });

    await createExpense({
      amountMinor: 25000,
      categoryId: cat1.id,
      expenseDate: '2026-12-12',
      description: 'Test item',
    });

    await deleteCategory({ id: cat1.id, reassignToCategoryId: cat2.id });

    const expenses = await listExpenses();
    expect(expenses).toHaveLength(1);
    expect(expenses[0].categoryId).toBe(cat2.id);
  });
});
