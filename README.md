# MyBudget — Personal Budget & Expense Tracking Application

MyBudget is a modern, mobile-first personal finance application designed to help ordinary people set monthly budgets, manage custom spending categories, record expenses and income, track savings goals, analyze reports, and reconcile expected vs actual balances (**Money Check**).

## Key Features

- **Modern Premium Fintech UI**: Light-first design with Midnight Navy (`#111827`), Electric Blue (`#2563EB`), Fresh Mint (`#34D399`), Warm Amber (`#F59E0B`), and Coral Red (`#EF6461`), plus optional Midnight Dark mode.
- **BDT (`৳`) & `Asia/Dhaka` Defaults**: Exact integer minor-unit (poisha) financial arithmetic (`1 BDT = 100 poisha`) to eliminate floating-point rounding errors.
- **100% Manual Category Control**: No auto-created categories or auto-allocated budgets.
- **Spending Alerts**: Calm warnings at 80%, 100%, and >100% for both monthly and category budgets.
- **Savings Goals**: Track goals, deposits, withdrawals, and target dates separately from expenses.
- **Money Check (Balance Reconciliation)**: Compare expected balance (`Opening Balance + Income - Expenses - Net Savings`) against actual cash/bank balance.
- **Reports & Analytics**: Real database charts using Recharts (category breakdown, budget vs actual, 6-month spending trend, income vs expenses).
- **Supabase Auth & PostgreSQL RLS**: Full row-level security isolation across all 11 financial tables, with an automatic Local Demo Mode fallback when Supabase environment variables are not configured.

## Local Development

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment variables**:
   Copy `.env.example` to `.env.local` and add your Supabase project URL and anon key:
   ```bash
   cp .env.example .env.local
   ```
   *(If `.env.local` is omitted, MyBudget automatically runs in Local Demo Mode using browser storage with full user isolation for local testing.)*

3. **Run the development server**:
   ```bash
   npm run dev
   ```

4. **Run unit & integration tests**:
   ```bash
   npm test
   ```

5. **Build for production**:
   ```bash
   npm run build
   ```

## Supabase Setup & Database Migration

1. Create a new project in [Supabase](https://supabase.com).
2. Open the **SQL Editor** in your Supabase dashboard (or use the Supabase CLI).
3. Run the migration file:
   - `supabase/migrations/001_initial_schema.sql`
4. This creates all 11 normalized tables (`profiles`, `user_preferences`, `monthly_budgets`, `categories`, `expenses`, `income`, `savings_goals`, `savings_contributions`, `opening_balances`, `balance_checks`, `financial_transactions`), triggers (`handle_new_user`, `update_updated_at_column`), indexes, and Row Level Security (`auth.uid() = user_id`) policies.
5. Copy your **Project URL** and **Anon Public Key** into `.env.local` (`VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`). Never expose `service_role` keys in frontend code.

## Deployment

1. Build the static bundle with `npm run build` (outputs to `dist/`).
2. Deploy `dist/` to **Vercel**, **Netlify**, or **Cloudflare Pages**.
3. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in your hosting provider's environment variables.
4. In Supabase **Authentication -> URL Configuration**, add your production domain to **Site URL** and **Redirect URLs**.
