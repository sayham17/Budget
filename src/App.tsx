import { AuthScreen } from './components/auth/AuthScreen';
import { AppShell } from './components/layout/AppShell';
import { AddExpenseModal } from './components/modals/AddExpenseModal';
import { AddIncomeModal } from './components/modals/AddIncomeModal';
import { ManageBudgetModal } from './components/modals/ManageBudgetModal';
import { ToastContainer } from './components/ui/ToastContainer';
import { AppProvider, useApp } from './context/AppContext';
import { CategoriesPage } from './pages/CategoriesPage';
import { ExpensesPage } from './pages/ExpensesPage';
import { HelpPage } from './pages/HelpPage';
import { HomePage } from './pages/HomePage';
import { MoneyCheckPage } from './pages/MoneyCheckPage';
import { MonthlyHistoryPage } from './pages/MonthlyHistoryPage';
import { MorePage } from './pages/MorePage';
import { ProfilePage } from './pages/ProfilePage';
import { ReportsPage } from './pages/ReportsPage';
import { SavingsPage } from './pages/SavingsPage';
import { SettingsPage } from './pages/SettingsPage';

function AppContent() {
  const {
    session,
    loadingAuth,
    activeRoute,
    toasts,
    dismissToast,
    addExpenseOpen,
    setAddExpenseOpen,
    addIncomeOpen,
    setAddIncomeOpen,
    manageBudgetOpen,
    setManageBudgetOpen,
  } = useApp();

  if (loadingAuth) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#2563EB] border-t-transparent" />
          <p className="text-sm font-medium text-[#64748B]">Loading MyBudget...</p>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <>
        <AuthScreen />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  const renderPage = () => {
    switch (activeRoute) {
      case 'home':
        return <HomePage />;
      case 'expenses':
        return <ExpensesPage />;
      case 'categories':
        return <CategoriesPage />;
      case 'savings':
        return <SavingsPage />;
      case 'more':
        return <MorePage />;
      case 'reports':
        return <ReportsPage />;
      case 'history':
        return <MonthlyHistoryPage />;
      case 'money-check':
        return <MoneyCheckPage />;
      case 'settings':
        return <SettingsPage />;
      case 'profile':
        return <ProfilePage />;
      case 'help':
        return <HelpPage />;
      default:
        return <HomePage />;
    }
  };

  return (
    <>
      <AppShell>{renderPage()}</AppShell>
      <AddExpenseModal isOpen={addExpenseOpen} onClose={() => setAddExpenseOpen(false)} />
      <AddIncomeModal isOpen={addIncomeOpen} onClose={() => setAddIncomeOpen(false)} />
      <ManageBudgetModal isOpen={manageBudgetOpen} onClose={() => setManageBudgetOpen(false)} />
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}

export function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}

export default App;
