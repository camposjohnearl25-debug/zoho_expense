import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, Link } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useSessionStore } from '@/src/store/session';
import { useUIStore } from '@/src/store/ui';
import { AppShell } from '@/src/components/layout/AppShell';
import { LoginPage } from '@/src/features/auth/LoginPage';
import { HomePage } from '@/src/features/home/HomePage';
import { ExpensesPage } from '@/src/features/expenses/ExpensesPage';
import { ReceiptScanPage } from '@/src/features/expenses/ReceiptScanPage';
import { ExportPage, ImportPage } from '@/src/features/expenses/ExpenseImportExport';
import { ReportsPage, ReportDetailPage } from '@/src/features/reports/ReportsPage';
import { ApprovalsPage } from '@/src/features/approvals/ApprovalsPage';
import { TripsPage } from '@/src/features/trips/TripsPage';
import { AdvancesPage } from '@/src/features/advances/AdvancesPage';
import { PurchaseRequestsPage } from '@/src/features/purchase-requests/PurchaseRequestsPage';
import { ReimbursementsPage, FundsPage, CardsPage } from '@/src/features/finance/FinancePages';
import { SyncCenterPage } from '@/src/features/sync/SyncCenterPage';
import { AnalyticsPage } from '@/src/features/analytics/AnalyticsPage';
import {
  SettingsPage,
  AuditLogPage,
  NotificationsPage,
  ProfilePage,
} from '@/src/features/admin/AdminPages';

const queryClient = new QueryClient();

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const isAuthenticated = useSessionStore((s) => s.isAuthenticated);
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <AppShell>{children}</AppShell>;
}

function NotFoundPage() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center text-center">
      <h1 className="text-[clamp(56px,10vw,120px)] font-bold leading-[0.9] tracking-[-0.05em]">
        Lost.
      </h1>
      <p className="mt-4 text-[16px] text-fg-2">The page you requested does not exist.</p>
      <Link
        to="/"
        className="mt-6 rounded-[6px] bg-fg px-5 py-2.5 text-[13px] font-medium text-bg hover:opacity-85"
      >
        Return home
      </Link>
    </div>
  );
}

export default function App() {
  const theme = useUIStore((s) => s.theme);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/" element={<ProtectedRoute><HomePage /></ProtectedRoute>} />
          <Route path="/expenses" element={<ProtectedRoute><ExpensesPage /></ProtectedRoute>} />
          <Route path="/expenses/import" element={<ProtectedRoute><ImportPage /></ProtectedRoute>} />
          <Route path="/expenses/export" element={<ProtectedRoute><ExportPage /></ProtectedRoute>} />
          <Route path="/expenses/scan" element={<ProtectedRoute><ReceiptScanPage /></ProtectedRoute>} />
          <Route path="/reports" element={<ProtectedRoute><ReportsPage /></ProtectedRoute>} />
          <Route path="/reports/:id" element={<ProtectedRoute><ReportDetailPage /></ProtectedRoute>} />
          <Route path="/approvals" element={<ProtectedRoute><ApprovalsPage /></ProtectedRoute>} />
          <Route path="/trips" element={<ProtectedRoute><TripsPage /></ProtectedRoute>} />
          <Route path="/advances" element={<ProtectedRoute><AdvancesPage /></ProtectedRoute>} />
          <Route path="/purchase-requests" element={<ProtectedRoute><PurchaseRequestsPage /></ProtectedRoute>} />
          <Route path="/reimbursements" element={<ProtectedRoute><ReimbursementsPage /></ProtectedRoute>} />
          <Route path="/funds" element={<ProtectedRoute><FundsPage /></ProtectedRoute>} />
          <Route path="/cards" element={<ProtectedRoute><CardsPage /></ProtectedRoute>} />
          <Route path="/analytics" element={<ProtectedRoute><AnalyticsPage /></ProtectedRoute>} />
          <Route path="/sync" element={<ProtectedRoute><SyncCenterPage /></ProtectedRoute>} />
          <Route path="/settings" element={<ProtectedRoute><SettingsPage /></ProtectedRoute>} />
          <Route path="/audit" element={<ProtectedRoute><AuditLogPage /></ProtectedRoute>} />
          <Route path="/notifications" element={<ProtectedRoute><NotificationsPage /></ProtectedRoute>} />
          <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
          <Route path="*" element={<ProtectedRoute><NotFoundPage /></ProtectedRoute>} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
