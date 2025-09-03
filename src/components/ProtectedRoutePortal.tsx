
import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useCustomerAuth } from '../hooks/useCustomerAuth';

const ProtectedRoutePortal: React.FC = () => {
  const { session, loading } = useCustomerAuth();

  if (loading) {
    return (
        <div className="fixed inset-0 bg-gray-100 flex justify-center items-center">
            <p className="text-lg font-semibold text-gray-700">Načítání...</p>
        </div>
    );
  }

  if (!session) {
    return <Navigate to="/portal/login" replace />;
  }

  return <Outlet />;
};

export default ProtectedRoutePortal;