

import React, { createContext, useContext, useState, ReactNode, useCallback, useEffect } from 'react';
import type { Vehicle, Customer, Rental, Invoice, ServiceRecord, Notification, CustomerInvitation, HandoverProtocol } from '../types';
import { BUSINESS_INFO } from '../constants';
import { supabase } from '../services/supabaseClient';
import type { AuthSession } from '@supabase/supabase-js';

interface DataContextType {
  loading: boolean;
  error: string | null;
  vehicles: Vehicle[];
  customers: Customer[];
  rentals: Rental[];
  invoices: Invoice[];
  invitations: CustomerInvitation[];
  notifications: Notification[];
  billingInfo: typeof BUSINESS_INFO;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<{ error: Error | null }>;
  logout: () => void;
  updateBillingInfo: (newInfo: typeof BUSINESS_INFO) => Promise<void>;
  addNotification: (message: string, type?: 'success' | 'error') => void;
  addVehicle: (vehicle: Omit<Vehicle, 'id' | 'serviceHistory' | 'pricing'>) => Promise<void>;
  updateVehicle: (vehicle: Vehicle) => Promise<void>;
  updateCustomer: (customer: Customer) => Promise<void>;
  addCustomer: (customer: Omit<Customer, 'id'>) => Promise<Customer | null>;
  addRental: (rental: Omit<Rental, 'id' | 'status' | 'startMileage' | 'endMileage' | 'pickupProtocol' | 'returnProtocol'>) => Promise<Rental | null>;
  addInvoice: (rentalId: string, status?: 'paid' | 'unpaid') => Promise<void>;
  addServiceRecord: (vehicleId: string, record: Omit<ServiceRecord, 'id'>) => Promise<void>;
  updateInvoiceStatus: (invoiceId: string, status: 'paid' | 'unpaid') => Promise<void>;
  addHandoverProtocol: (rentalId: string, type: 'pickup' | 'return', protocol: Omit<HandoverProtocol, 'timestamp'>, options: { billingOption: 'none' | 'paid' | 'transfer' }) => Promise<void>;
  startRental: (rentalId: string, mileage: number) => Promise<void>;
  createInvitation: () => Promise<string | null>;
  getInvitationById: (id: string) => Promise<CustomerInvitation | null>;
  registerCustomerFromInvitation: (invitationId: string, customerData: Omit<Customer, 'id'>) => Promise<Customer | null>;
}

const DataContext = createContext<DataContextType | undefined>(undefined);

export const DataProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [rentals, setRentals] = useState<Rental[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [invitations, setInvitations] = useState<CustomerInvitation[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [billingInfo, setBillingInfo] = useState(BUSINESS_INFO);
  const [session, setSession] = useState<AuthSession | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  const addNotification = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    const id = Date.now();
    setNotifications(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
        setNotifications(prev => prev.filter(n => n.id !== id));
    }, 5000);
  }, []);
  
  // FIX: Updated Supabase auth calls to v2 API.
  useEffect(() => {
    const getInitialSession = async () => {
        const { data: { session } } = await supabase.auth.getSession();
        setSession(session);
        // FIX: Removed setLoading(false) to prevent UI flicker before data is loaded.
    };

    getInitialSession();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
        setSession(session);
    });

    return () => {
        subscription?.unsubscribe();
    };
  }, []);

  // FIX: Updated Supabase auth calls to v2 API.
  const login = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error: error as Error | null };
  };

  const logout = async () => {
    const { error: signOutError } = await supabase.auth.signOut();
    if (signOutError) {
      console.error('Error signing out:', signOutError)
    }
    // Reset state to avoid showing old data on next login
    setVehicles([]);
    setCustomers([]);
    setRentals([]);
    setInvoices([]);
    setInvitations([]);
    setError(null);
    setIsAuthenticated(false);
  };

  useEffect(() => {
    const fetchData = async () => {
      if (!session) {
          setIsAuthenticated(false);
          setLoading(false); // Make sure to stop loading if there's no session
          return;
      }

      setLoading(true);
      try {
        // Check user role from profiles table first
        const { data: profile, error: profileError } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', session.user.id)
          .single();

        if (profileError || !profile || profile.role !== 'admin') {
          setIsAuthenticated(false);
          setLoading(false);
          return;
        }
      
        setIsAuthenticated(true);
        setError(null);

        const [
          vehiclesRes,
          customersRes,
          rentalsRes,
          invoicesRes,
          invitationsRes,
          settingsRes,
        ] = await Promise.all([
          supabase.from('vehicles').select('*, service_history(*)'),
          supabase.from('customers').select('*'),
          supabase.from('rentals').select('*'),
          supabase.from('invoices').select('*'),
          supabase.from('customer_invitations').select('*'),
          supabase.from('settings').select('billing_info').eq('id', 1).single(),
        ]);

        if (vehiclesRes.error) throw vehiclesRes.error;
        if (customersRes.error) throw customersRes.error;
        if (rentalsRes.error) throw rentalsRes.error;
        if (invoicesRes.error) throw invoicesRes.error;
        if (invitationsRes.error) throw invitationsRes.error;
        
        const formattedVehicles = vehiclesRes.data.map((v: any) => ({ ...v, serviceHistory: v.service_history || [] }));

        setVehicles(formattedVehicles);
        setCustomers(customersRes.data);
        setRentals(rentalsRes.data);
        setInvoices(invoicesRes.data);
        setInvitations(invitationsRes.data);

        // FIX: Added optional chaining to prevent crash if settingsRes.data is null.
        if (settingsRes.data?.billing_info) {
          // FIX: Correctly cast settings data to prevent type errors.
          setBillingInfo(settingsRes.data.billing_info as typeof BUSINESS_INFO);
        }
        
      } catch (e: any) {
        setError(e.message);
        addNotification('Nepodařilo se načíst data z databáze.', 'error');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [session, addNotification]);
  
  const updateBillingInfo = async (newInfo: typeof BUSINESS_INFO) => {
    const oldInfo = billingInfo;
    setBillingInfo(newInfo);
    const { error } = await supabase.from('settings').upsert({ id: 1, billing_info: newInfo });
    if (error) {
        setBillingInfo(oldInfo);
        addNotification('Nepodařilo se uložit fakturační údaje.', 'error');
    } else {
        addNotification('Fakturační údaje byly aktualizovány.');
    }
  };

  const addVehicle = async (vehicle: Omit<Vehicle, 'id' | 'serviceHistory' | 'pricing'>) => {
    const vehicleData = {
        ...vehicle,
        pricing: { hour4: 500, hour6: 700, hour12: 900, day: 1200 }
    };
    const { data, error } = await supabase.from('vehicles').insert(vehicleData).select('*, service_history(*)').single();
    if (error) {
        addNotification('Nepodařilo se přidat vozidlo.', 'error');
    } else if (data) {
        setVehicles(prev => [...prev, {...(data as any), serviceHistory: []}]);
        addNotification('Vozidlo bylo úspěšně přidáno.');
    }
  };

  const updateVehicle = async (updatedVehicle: Vehicle) => {
    const { id, serviceHistory, ...updateData } = updatedVehicle;
    const { error } = await supabase.from('vehicles').update(updateData).eq('id', id);
    if (error) {
        addNotification('Nepodařilo se aktualizovat ceny vozidla.', 'error');
    } else {
        setVehicles(prev => prev.map(v => v.id === id ? updatedVehicle : v));
        addNotification('Ceny vozidla byly aktualizovány.');
    }
  };

  const addCustomer = async (customer: Omit<Customer, 'id'>): Promise<Customer | null> => {
    const { data, error } = await supabase.from('customers').insert(customer).select().single();
    if (error) {
      addNotification('Nepodařilo se vytvořit zákazníka.', 'error');
      return null;
    }
    if (data) {
      setCustomers(prev => [...prev, data]);
      addNotification('Zákazník byl úspěšně vytvořen.');
      return data;
    }
    return null;
  };
  
  const updateCustomer = async (updatedCustomer: Customer) => {
    const { id, ...updateData } = updatedCustomer;
    const { error } = await supabase.from('customers').update(updateData).eq('id', id);
    if (error) {
      addNotification('Nepodařilo se uložit změny zákazníka.', 'error');
    } else {
      setCustomers(prev => prev.map(c => c.id === id ? updatedCustomer : c));
      addNotification('Změny zákazníka byly uloženy.');
    }
  };

  const addRental = async (rental: Omit<Rental, 'id' | 'status' | 'startMileage' | 'endMileage' | 'pickupProtocol' | 'returnProtocol'>): Promise<Rental | null> => {
    const now = new Date();
    const startDate = new Date(rental.startDate);
    const status = startDate <= now ? 'active' : 'upcoming';
    const newRentalData = { ...rental, status };

    const { data, error } = await supabase.from('rentals').insert(newRentalData).select().single();
    if (error) {
      addNotification('Nepodařilo se vytvořit pronájem.', 'error');
      return null;
    }
    if (data) {
      setRentals(prev => [...prev, data]);
      addNotification('Nový pronájem byl úspěšně vytvořen.');
      return data;
    }
    return null;
  };

  const addInvoice = async (rentalId: string, status: 'paid' | 'unpaid' = 'unpaid') => {
    const rental = rentals.find(r => r.id === rentalId);
    // FIX: Updated property access to snake_case to match database schema.
    const customer = customers.find(c => c.id === rental?.customer_id);
    // FIX: Updated property access to snake_case to match database schema.
    const vehicle = vehicles.find(v => v.id === rental?.vehicle_id);

    if (!rental || !customer || !vehicle) {
      addNotification("Nepodařilo se vytvořit fakturu: chybějící data.", 'error');
      return;
    }
    
    const issueDate = new Date();
    const dueDate = new Date();
    dueDate.setDate(issueDate.getDate() + 14);
    const vs = `${issueDate.getFullYear()}${(invoices.length + 1).toString().padStart(4, '0')}`;

    const newInvoice: Omit<Invoice, 'id'> = {
      // FIX: Updated property access to snake_case to match database schema.
      rental_id: rental.id,
      issueDate: issueDate.toISOString().split('T')[0],
      dueDate: dueDate.toISOString().split('T')[0],
      amount: rental.totalPrice,
      status: status,
      supplier: {
        name: billingInfo.name,
        address: billingInfo.address,
        idNumber: billingInfo.ico,
        bankAccount: billingInfo.bankAccount,
        email: billingInfo.contactEmail,
      },
      customer: {
        name: customer.fullName,
        address: customer.address,
        idNumber: customer.idNumber,
        email: customer.email,
        phone: customer.phone,
      },
      items: [{
        description: `Pronájem vozidla ${vehicle.make} ${vehicle.model} (${new Date(rental.startDate).toLocaleDateString('cs-CZ')} - ${new Date(rental.endDate).toLocaleDateString('cs-CZ')})`,
        quantity: 1,
        unitPrice: rental.totalPrice,
        total: rental.totalPrice,
      }],
      variableSymbol: vs,
    };
    
    const { data, error } = await supabase.from('invoices').insert(newInvoice).select().single();
    if (error) {
      addNotification('Nepodařilo se uložit fakturu do databáze.', 'error');
    } else if(data) {
      setInvoices(prev => [...prev, data]);
      addNotification(`Faktura byla úspěšně vytvořena.`);
    }
  };

    const addServiceRecord = async (vehicleId: string, record: Omit<ServiceRecord, 'id'>) => {
        const recordData = { ...record, vehicle_id: vehicleId };
        const { data, error } = await supabase.from('service_history').insert(recordData).select().single();
        if (error) {
            addNotification('Nepodařilo se přidat servisní záznam.', 'error');
        } else if (data) {
            setVehicles(prev => prev.map(v => 
                v.id === vehicleId 
                ? { ...v, serviceHistory: [...v.serviceHistory, data] }
                : v
            ));
            addNotification('Servisní záznam byl přidán.');
        }
    };

  const updateInvoiceStatus = async (invoiceId: string, status: 'paid' | 'unpaid') => {
    const { error } = await supabase.from('invoices').update({ status }).eq('id', invoiceId);
    if (error) {
      addNotification('Chyba při aktualizaci stavu faktury.', 'error');
    } else {
      setInvoices(prev => prev.map(inv => inv.id === invoiceId ? { ...inv, status } : inv));
      addNotification('Stav faktury byl aktualizován.');
    }
  };
  
  const addHandoverProtocol = async (rentalId: string, type: 'pickup' | 'return', protocolData: Omit<HandoverProtocol, 'timestamp'>, options: { billingOption: 'none' | 'paid' | 'transfer' }) => {
    const rental = rentals.find(r => r.id === rentalId);
    if (!rental) return;

    const newProtocol: HandoverProtocol = { ...protocolData, timestamp: new Date().toISOString() };
    let updatedRentalData: Partial<Rental> = {};

    if (type === 'pickup') {
      updatedRentalData = {
        status: 'active',
        startDate: new Date().toISOString(),
        startMileage: protocolData.mileage,
        pickupProtocol: newProtocol,
      };
    } else {
      const actualEndDate = new Date();
      updatedRentalData = {
        status: 'completed',
        endDate: actualEndDate < new Date(rental.endDate) ? actualEndDate.toISOString() : rental.endDate,
        endMileage: protocolData.mileage,
        returnProtocol: newProtocol,
      };
    }

    const { data: updatedRental, error } = await supabase.from('rentals').update(updatedRentalData).eq('id', rentalId).select().single();

    if (error) {
      addNotification('Chyba při ukládání protokolu.', 'error');
    } else if (updatedRental) {
      setRentals(prev => prev.map(r => r.id === rentalId ? updatedRental : r));
      if (type === 'return') {
        if (options.billingOption === 'paid') addInvoice(rentalId, 'paid');
        else if (options.billingOption === 'transfer') addInvoice(rentalId, 'unpaid');
      }
      addNotification(`Protokol uložen, pronájem ${type === 'pickup' ? 'zahájen' : 'dokončen'}.`);
    }
  };
  
  const startRental = async (rentalId: string, mileage: number) => {
    const updateData = { status: 'active' as 'active', startDate: new Date().toISOString(), startMileage: mileage };
    const { data, error } = await supabase.from('rentals').update(updateData).eq('id', rentalId).select().single();
    if (error) {
      addNotification('Nepodařilo se zahájit pronájem.', 'error');
    } else if (data) {
      setRentals(prev => prev.map(r => r.id === rentalId ? data : r));
      addNotification('Pronájem byl zahájen.');
    }
  };

  const createInvitation = async (): Promise<string | null> => {
    const { data, error } = await supabase.from('customer_invitations').insert({ status: 'pending' }).select().single();
    if (error || !data) {
      addNotification('Nepodařilo se vytvořit pozvánku.', 'error');
      return null;
    }
    setInvitations(prev => [...prev, data]);
    addNotification('Odkaz pro pozvání zákazníka byl vytvořen.');
    const baseUrl = window.location.href.split('#')[0];
    return `${baseUrl}#/register/${data.id}`;
  };

  const getInvitationById = async (id: string): Promise<CustomerInvitation | null> => {
    const { data, error } = await supabase.from('customer_invitations').select('*').eq('id', id).single();
    if (error) {
        addNotification('Pozvánka nenalezena.', 'error');
        return null;
    }
    return data;
  };
  
  const registerCustomerFromInvitation = async (invitationId: string, customerData: Omit<Customer, 'id'>): Promise<Customer | null> => {
    const newCustomer = await addCustomer(customerData);
    if (!newCustomer) {
      return null;
    }
    
    const { error: updateError } = await supabase.from('customer_invitations').update({ status: 'completed', customer_id: newCustomer.id }).eq('id', invitationId);
    if (updateError) {
      addNotification('Chyba při aktualizaci stavu pozvánky.', 'error');
    } else {
        // FIX: Updated property access to snake_case to match database schema.
        setInvitations(prev => prev.map(inv => inv.id === invitationId ? { ...inv, status: 'completed', customer_id: newCustomer.id } : inv));
    }

    return newCustomer;
  };

  return (
    <DataContext.Provider value={{ loading, error, vehicles, customers, rentals, invoices, invitations, notifications, billingInfo, isAuthenticated, login, logout, updateBillingInfo, addNotification, addVehicle, updateVehicle, addCustomer, updateCustomer, addRental, addInvoice, addServiceRecord, updateInvoiceStatus, addHandoverProtocol, startRental, createInvitation, getInvitationById, registerCustomerFromInvitation }}>
      {children}
    </DataContext.Provider>
  );
};

export const useData = (): DataContextType => {
  const context = useContext(DataContext);
  if (context === undefined) {
    throw new Error('useData must be used within a DataProvider');
  }
  return context;
};