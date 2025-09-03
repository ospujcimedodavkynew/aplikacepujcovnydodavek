
import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { supabase } from '../services/supabaseClient';
import type { AuthSession } from '@supabase/supabase-js';
import type { Customer } from '../types';

interface CustomerAuthContextType {
  session: AuthSession | null | undefined; // Allow undefined during initial check
  customer: Customer | null;
  loading: boolean;
  loginWithMagicLink: (email: string) => Promise<{ error: Error | null }>;
  logout: () => Promise<void>;
}

const CustomerAuthContext = createContext<CustomerAuthContextType | undefined>(undefined);

export const CustomerAuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<AuthSession | null | undefined>(undefined);
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [loading, setLoading] = useState(true);

  // FIX: Updated Supabase auth calls to v2 API.
  useEffect(() => {
    const checkSession = async () => {
        const { data: { session } } = await supabase.auth.getSession();
        setSession(session);
        // Loading will be set to false in the second useEffect after profile is fetched or confirmed not to exist.
    };

    checkSession();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
        setSession(session);
    });

    return () => {
        subscription?.unsubscribe();
    };
  }, []);

  useEffect(() => {
    const fetchCustomerProfile = async () => {
        if (session?.user) {
            // No need to set loading(true) here as it's handled by initial state
            try {
                // RLS on the customers table will ensure we only get the profile
                // for the currently logged in user (based on user_id).
                const { data, error } = await supabase
                    .from('customers')
                    .select('*')
                    .eq('user_id', session.user.id)
                    .single();

                if (error) {
                    throw error;
                }
                setCustomer(data);
            } catch (error) {
                console.error('Error fetching customer profile:', error);
                setCustomer(null);
            } finally {
                setLoading(false);
            }
        } else {
            setCustomer(null);
            if (session !== undefined) { // Only stop loading if session check is complete
              setLoading(false);
            }
        }
    };
    
    fetchCustomerProfile();
  }, [session]);

  // FIX: Updated Supabase auth calls to v2 API.
  const loginWithMagicLink = async (email: string) => {
    setLoading(true);
    const { error } = await supabase.auth.signInWithOtp({ 
      email,
      options: {
          emailRedirectTo: window.location.origin + '/#/portal/dashboard',
      }
    });
    setLoading(false);
    return { error: error as Error | null };
  };

  const logout = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      console.error('Error signing out:', error);
    }
    setCustomer(null);
    setSession(null);
  };

  const value = {
    session,
    customer,
    loading,
    loginWithMagicLink,
    logout,
  };

  // Render children only when loading is finished to avoid flicker
  return <CustomerAuthContext.Provider value={value}>{!loading && children}</CustomerAuthContext.Provider>;
};

export const useCustomerAuth = (): CustomerAuthContextType => {
  const context = useContext(CustomerAuthContext);
  if (context === undefined) {
    throw new Error('useCustomerAuth must be used within a CustomerAuthProvider');
  }
  return context;
};
