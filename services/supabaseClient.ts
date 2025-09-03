import { createClient } from '@supabase/supabase-js';
import type { Vehicle, Customer, Rental, Invoice, ServiceRecord, CustomerInvitation } from '../types';

const supabaseUrl = process.env.REACT_APP_SUPABASE_URL;
const supabaseAnonKey = process.env.REACT_APP_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Supabase URL and Anon Key must be provided in .env file with REACT_APP_ prefix');
}

// FIX: Corrected the Database interface to match the actual schema. This resolves a cascade of 'never' type errors across the application.
export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: { id: string; role: string };
        Insert: { id: string; role?: string };
        Update: { id?: string; role?: string };
      };
      vehicles: {
        Row: Omit<Vehicle, 'serviceHistory'>;
        Insert: Omit<Vehicle, 'id' | 'serviceHistory'>;
        Update: Partial<Omit<Vehicle, 'id' | 'serviceHistory'>>;
      };
      customers: {
        Row: Customer & { user_id?: string | null };
        Insert: Omit<Customer, 'id'> & { user_id?: string };
        Update: Partial<Omit<Customer, 'id'>> & { user_id?: string };
      };
       service_history: {
        Row: ServiceRecord & { vehicle_id: string };
        Insert: Omit<ServiceRecord, 'id'> & { vehicle_id: string };
        Update: Partial<Omit<ServiceRecord, 'id'>> & { vehicle_id?: string };
      };
      rentals: {
        Row: Rental;
        Insert: Omit<Rental, 'id'>;
        Update: Partial<Omit<Rental, 'id'>>;
      };
      invoices: {
        Row: Invoice;
        Insert: Omit<Invoice, 'id'>;
        Update: Partial<Omit<Invoice, 'id'>>;
      };
      customer_invitations: {
        Row: CustomerInvitation;
        Insert: Omit<CustomerInvitation, 'id' | 'createdAt'>;
        Update: Partial<Omit<CustomerInvitation, 'id' | 'createdAt'>>;
      };
      settings: {
        // FIX: Changed id type from literal 1 to number to fix Supabase type generation.
        Row: { id: number; billing_info: any };
        Insert: { id: number; billing_info: any };
        Update: { id?: number; billing_info?: any };
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      [_ in never]: never;
    };
  };
}


export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey);