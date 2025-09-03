
import { createClient } from '@supabase/supabase-js';
import type { Vehicle, Customer, Rental, Invoice, ServiceRecord, CustomerInvitation } from '../types';
import { BUSINESS_INFO } from '../constants';

const supabaseUrl = process.env.REACT_APP_SUPABASE_URL;
const supabaseAnonKey = process.env.REACT_APP_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Supabase URL and Anon Key must be provided in .env file with REACT_APP_ prefix');
}

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: { id: string; role: string };
        Insert: { id: string; role?: string };
        Update: { id?: string; role?: string };
      };
      vehicles: {
        Row: Omit<Vehicle, 'service_history'>;
        Insert: Omit<Vehicle, 'id' | 'service_history'>;
        Update: Partial<Omit<Vehicle, 'id' | 'service_history'>>;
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
        Insert: Omit<CustomerInvitation, 'id' | 'created_at'>;
        Update: Partial<Omit<CustomerInvitation, 'id' | 'created_at'>>;
      };
      settings: {
        // FIX: Replaced 'any' with a specific type and allowed null to improve type safety and resolve Supabase client typing issues.
        Row: { id: number; billing_info: typeof BUSINESS_INFO | null };
        Insert: { id: number; billing_info: typeof BUSINESS_INFO };
        Update: { id?: number; billing_info?: typeof BUSINESS_INFO };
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
