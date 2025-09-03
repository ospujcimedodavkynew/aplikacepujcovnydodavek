
import React from 'react';
import { HashRouter, Route, Routes, Navigate, Outlet } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import FleetPage from './pages/FleetPage';
import CustomersPage from './pages/CustomersPage';
import RentalsPage from './pages/RentalsPage';
import CalendarPage from './pages/CalendarPage';
import FinancesPage from './pages/FinancesPage';
import ContractsPage from './pages/ContractsPage';
import { DataProvider, useData } from './hooks/useDataContext';
import Toast from './components/Toast';
import CustomerDetailPage from './pages/CustomerDetailPage';
import CustomerRegistrationPage from './pages/CustomerRegistrationPage';
import ContractViewerPage from './pages/ContractViewerPage';
import LoginPage from './pages/LoginPage';
import { CustomerAuthProvider } from './hooks/useCustomerAuth';
import PortalLoginPage from './pages/portal/PortalLoginPage';
import PortalDashboardPage from './pages/portal/PortalDashboardPage';
import ProtectedRoutePortal from './components/ProtectedRoutePortal';
import PortalLayout from './components/PortalLayout';
import InvoiceViewerPage from './pages/InvoiceViewerPage';


const LoadingScreen: React.FC = () => (
  <div className="fixed inset-0 bg-gray-100 flex flex-col justify-center items-center">
    <svg className="animate-spin h-12 w-12 text-blue-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
    </svg>
    <p className="mt-4 text-lg font-semibold text-gray-700">Načítání dat...</p>
  </div>
);

const ErrorScreen: React.FC<{ message: string }> = ({ message }) => (
  <div className="fixed inset-0 bg-gray-100 flex flex-col justify-center items-center p-4">
     <div className="w-full max-w-md bg-white p-8 rounded-xl shadow-lg text-center">
        <h1 className="text-2xl font-bold text-red-600 mb-4">Chyba aplikace</h1>
        <p className="text-gray-700 mb-2">Nepodařilo se připojit k databázi.</p>
        <p className="text-xs text-gray-500 bg-red-50 p-2 rounded-md">{message}</p>
        <p className="text-gray-600 mt-4">Zkontrolujte prosím své připojení k internetu a správnost konfiguračních klíčů.</p>
    </div>
  </div>
);

const AdminApp: React.FC = () => {
  const { notifications, loading, error } = useData();

  if (loading) return <LoadingScreen />;
  if (error) return <ErrorScreen message={error} />;

  return (
    <>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/fleet" element={<FleetPage />} />
          <Route path="/customers" element={<CustomersPage />} />
          <Route path="/customers/:customerId" element={<CustomerDetailPage />} />
          <Route path="/rentals" element={<RentalsPage />} />
          <Route path="/calendar" element={<CalendarPage />} />
          <Route path="/finances" element={<FinancesPage />} />
          <Route path="/contracts" element={<ContractsPage />} />
        </Routes>
      </Layout>
      <div aria-live="assertive" className="fixed inset-0 flex items-end px-4 py-6 pointer-events-none sm:p-6 sm:items-start z-[100]">
        <div className="w-full flex flex-col items-center space-y-4 sm:items-end">
          {notifications.map(n => (
            <Toast
              key={n.id}
              id={n.id}
              message={n.message}
              type={n.type}
              onDismiss={() => {}} // The context handles removal
            />
          ))}
        </div>
      </div>
    </>
  );
}

const ProtectedAdminRoute: React.FC = () => {
    const { isAuthenticated } = useData();
    if (!isAuthenticated) {
        return <Navigate to="/login" replace />;
    }
    return <AdminApp />;
};

const CustomerPortal: React.FC = () => {
    return (
        <PortalLayout>
            <Outlet />
        </PortalLayout>
    )
};


const AppContent: React.FC = () => {
    return (
        <Routes>
            {/* PUBLIC ROUTES */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register/:invitationId" element={<CustomerRegistrationPage />} />

            {/* CUSTOMER PORTAL ROUTES */}
            <Route path="/portal/login" element={<PortalLoginPage />} />
            <Route element={<ProtectedRoutePortal />}>
                <Route element={<CustomerPortal />}>
                    <Route path="/portal" element={<Navigate to="/portal/dashboard" replace />} />
                    <Route path="/portal/dashboard" element={<PortalDashboardPage />} />
                </Route>
                 {/* Standalone viewers for portal users */}
                <Route path="/portal/contract/:rentalId" element={<ContractViewerPage />} />
                <Route path="/portal/invoice/:invoiceId" element={<InvoiceViewerPage />} />
            </Route>

            {/* ADMIN ROUTES */}
            <Route path="/*" element={<ProtectedAdminRoute />} />
        </Routes>
    );
};


const App: React.FC = () => {
  return (
    <DataProvider>
      <CustomerAuthProvider>
        <HashRouter>
          <AppContent />
        </HashRouter>
      </CustomerAuthProvider>
    </DataProvider>
  );
};

export default App;