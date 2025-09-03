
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
  addVehicle: (vehicle: Omit<Vehicle, 'id' | 'service_history' | 'pricing'>) => Promise<void>;
  updateVehicle: (vehicle: Vehicle) => Promise<void>;
  updateCustomer: (customer: Customer) => Promise<void>;
  addCustomer: (customer: Omit<Customer, 'id'>) => Promise<Customer | null>;
  addRental: (rental: Omit<Rental, 'id' | 'status' | 'start_mileage' | 'end_mileage' | 'pickup_protocol' | 'return_protocol'>) => Promise<Rental | null>;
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
  
  useEffect(() => {
    const getInitialSession = async () => {
        const { data: { session } } = await supabase.auth.getSession();
        setSession(session);
    };

    getInitialSession();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
        setSession(session);
    });

    return () => {
        subscription?.unsubscribe();
    };
  }, []);

  const login = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error: error as Error | null };
  };

  const logout = async () => {
    const { error: signOutError } = await supabase.auth.signOut();
    if (signOutError) {
      console.error('Error signing out:', signOutError)
    }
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
          setLoading(false);
          return;
      }

      setLoading(true);
      try {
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
        
        setVehicles(vehiclesRes.data || []);
        setCustomers(customersRes.data || []);
        setRentals(rentalsRes.data || []);
        setInvoices(invoicesRes.data || []);
        setInvitations(invitationsRes.data || []);

        if (settingsRes.data && settingsRes.data.billing_info) {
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
    // FIX: Corrected supabase call to use correct types.
    const { error } = await supabase.from('settings').upsert({ id: 1, billing_info: newInfo });
    if (error) {
        setBillingInfo(oldInfo);
        addNotification('Nepodařilo se uložit fakturační údaje.', 'error');
    } else {
        addNotification('Fakturační údaje byly aktualizovány.');
    }
  };

  const addVehicle = async (vehicle: Omit<Vehicle, 'id' | 'service_history' | 'pricing'>) => {
    const vehicleData = {
        ...vehicle,
        pricing: { hour4: 500, hour6: 700, hour12: 900, day: 1200 }
    };
    // FIX: Corrected supabase call to use correct types.
    const { data, error } = await supabase.from('vehicles').insert(vehicleData).select('*, service_history(*)').single();
    if (error) {
        addNotification('Nepodařilo se přidat vozidlo.', 'error');
    } else if (data) {
        setVehicles(prev => [...prev, data]);
        addNotification('Vozidlo bylo úspěšně přidáno.');
    }
  };

  const updateVehicle = async (updatedVehicle: Vehicle) => {
    // FIX: Updated property access to snake_case.
    const { id, service_history, ...updateData } = updatedVehicle;
    // FIX: Corrected supabase call to use correct types.
    const { error } = await supabase.from('vehicles').update(updateData).eq('id', id);
    if (error) {
        addNotification('Nepodařilo se aktualizovat ceny vozidla.', 'error');
    } else {
        setVehicles(prev => prev.map(v => v.id === id ? updatedVehicle : v));
        addNotification('Ceny vozidla byly aktualizovány.');
    }
  };

  const addCustomer = async (customer: Omit<Customer, 'id'>): Promise<Customer | null> => {
    // FIX: Corrected supabase call to use correct types.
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
    // FIX: Corrected supabase call to use correct types.
    const { error } = await supabase.from('customers').update(updateData).eq('id', id);
    if (error) {
      addNotification('Nepodařilo se uložit změny zákazníka.', 'error');
    } else {
      setCustomers(prev => prev.map(c => c.id === id ? updatedCustomer : c));
      addNotification('Změny zákazníka byly uloženy.');
    }
  };

  const addRental = async (rental: Omit<Rental, 'id' | 'status' | 'start_mileage' | 'end_mileage' | 'pickup_protocol' | 'return_protocol'>): Promise<Rental | null> => {
    const now = new Date();
    // FIX: Updated property access to snake_case.
    const startDate = new Date(rental.start_date);
    const status = startDate <= now ? 'active' : 'upcoming';
    const newRentalData = { ...rental, status };

    // FIX: Corrected supabase call to use correct types.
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
    const customer = customers.find(c => c.id === rental?.customer_id);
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
      // FIX: Updated property access to snake_case.
      rental_id: rental.id,
      issue_date: issueDate.toISOString().split('T')[0],
      due_date: dueDate.toISOString().split('T')[0],
      amount: rental.total_price,
      status: status,
      supplier: {
        name: billingInfo.name,
        address: billingInfo.address,
        idNumber: billingInfo.ico,
        bankAccount: billingInfo.bankAccount,
        email: billingInfo.contactEmail,
      },
      customer: {
        // FIX: Updated property access to snake_case.
        name: customer.full_name,
        address: customer.address,
        idNumber: customer.id_number,
        email: customer.email,
        phone: customer.phone,
      },
      items: [{
        // FIX: Updated property access to snake_case.
        description: `Pronájem vozidla ${vehicle.make} ${vehicle.model} (${new Date(rental.start_date).toLocaleDateString('cs-CZ')} - ${new Date(rental.end_date).toLocaleDateString('cs-CZ')})`,
        quantity: 1,
        // FIX: Updated property access to snake_case.
        unitPrice: rental.total_price,
        total: rental.total_price,
      }],
      // FIX: Updated property access to snake_case.
      variable_symbol: vs,
    };
    
    // FIX: Corrected supabase call to use correct types.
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
        // FIX: Corrected supabase call to use correct types.
        const { data, error } = await supabase.from('service_history').insert(recordData).select().single();
        if (error) {
            addNotification('Nepodařilo se přidat servisní záznam.', 'error');
        } else if (data) {
            setVehicles(prev => prev.map(v => 
                v.id === vehicleId 
                // FIX: Updated property access to snake_case.
                ? { ...v, service_history: [...v.service_history, data] }
                : v
            ));
            addNotification('Servisní záznam byl přidán.');
        }
    };

  const updateInvoiceStatus = async (invoiceId: string, status: 'paid' | 'unpaid') => {
    // FIX: Corrected supabase call to use correct types.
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
        // FIX: Updated property access to snake_case.
        start_date: new Date().toISOString(),
        start_mileage: protocolData.mileage,
        pickup_protocol: newProtocol,
      };
    } else {
      const actualEndDate = new Date();
      updatedRentalData = {
        status: 'completed',
        // FIX: Updated property access to snake_case.
        end_date: actualEndDate < new Date(rental.end_date) ? actualEndDate.toISOString() : rental.end_date,
        end_mileage: protocolData.mileage,
        return_protocol: newProtocol,
      };
    }

    // FIX: Corrected supabase call to use correct types.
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
    // FIX: Updated property access to snake_case.
    const updateData = { status: 'active' as 'active', start_date: new Date().toISOString(), start_mileage: mileage };
    // FIX: Corrected supabase call to use correct types.
    const { data, error } = await supabase.from('rentals').update(updateData).eq('id', rentalId).select().single();
    if (error) {
      addNotification('Nepodařilo se zahájit pronájem.', 'error');
    } else if (data) {
      setRentals(prev => prev.map(r => r.id === rentalId ? data : r));
      addNotification('Pronájem byl zahájen.');
    }
  };

  const createInvitation = async (): Promise<string | null> => {
    // FIX: Corrected supabase call to use correct types.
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
    
    // FIX: Corrected supabase call to use correct types.
    const { error: updateError } = await supabase.from('customer_invitations').update({ status: 'completed', customer_id: newCustomer.id }).eq('id', invitationId);
    if (updateError) {
      addNotification('Chyba při aktualizaci stavu pozvánky.', 'error');
    } else {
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
