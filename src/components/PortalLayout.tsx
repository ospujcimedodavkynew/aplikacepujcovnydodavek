

import React from 'react';
import { useCustomerAuth } from '../hooks/useCustomerAuth';
import { LogoIcon, LogoutIcon } from './Icons';

interface PortalLayoutProps {
  children: React.ReactNode;
}

const PortalLayout: React.FC<PortalLayoutProps> = ({ children }) => {
  const { customer, logout } = useCustomerAuth();

  return (
    <div className="min-h-screen bg-gray-100 font-sans">
      <header className="bg-white shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
                <LogoIcon className="h-8 w-8 text-blue-600" />
                <span className="ml-3 text-xl font-bold text-gray-800">Zákaznický Portál</span>
            </div>
            <div className="flex items-center">
                <span className="text-gray-700 mr-4">
                    {/* FIX: Updated property access to snake_case. */}
                    Přihlášen: <span className="font-semibold">{customer?.full_name}</span>
                </span>
                <button
                    onClick={logout}
                    className="flex items-center text-sm font-medium text-gray-500 hover:text-red-600 transition-colors"
                    title="Odhlásit se"
                >
                    <LogoutIcon className="h-6 w-6" />
                </button>
            </div>
          </div>
        </div>
      </header>
      <main className="py-10">
        <div className="max-w-7xl mx-auto sm:px-6 lg:px-8">
            {children}
        </div>
      </main>
    </div>
  );
};

export default PortalLayout;
