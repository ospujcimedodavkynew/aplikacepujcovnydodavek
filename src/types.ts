
export interface Vehicle {
  id: string;
  make: 'Opel' | 'Renault' | 'Fiat' | 'Peugeot';
  model: 'Movano' | 'Master' | 'Ducato' | 'Boxer';
  license_plate: string;
  year: number;
  vin: string;
  stk_due_date: string; // ISO date string
  service_history: ServiceRecord[];
  pricing: {
    hour4: number;
    hour6: number;
    hour12: number;
    day: number;
  };
}

export interface Customer {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  address: string;
  id_number: string; // "číslo OP"
  driving_license: string;
  driving_license_front_url?: string; // base64 data URL
  driving_license_back_url?: string; // base64 data URL
}

export interface ServiceRecord {
  id: string;
  date: string; // ISO date string
  description: string;
  cost: number;
}

export interface HandoverProtocol {
  timestamp: string; // ISO date string
  mileage: number;
  // FIX: Renamed fuelLevel to fuel_level to match database schema.
  fuel_level: number; // 0, 0.25, 0.5, 0.75, 1
  notes: string;
  photos: string[]; // Array of base64 data URLs
  signature: string; // base64 data URL
}

export interface Rental {
  id: string;
  customer_id: string;
  vehicle_id: string;
  start_date: string; // ISO date string
  end_date: string; // ISO date string
  total_price: number;
  status: 'upcoming' | 'active' | 'completed';
  contract_details: string; // Simple HTML/text representation of the contract
  start_mileage?: number;
  end_mileage?: number;
  pickup_protocol?: HandoverProtocol;
  return_protocol?: HandoverProtocol;
}

export interface InvoiceParty {
  name: string;
  address: string;
  // FIX: Renamed idNumber to id_number to match database schema.
  id_number?: string;
  phone?: string;
  email?: string;
  // FIX: Renamed bankAccount to bank_account to match database schema.
  bank_account?: string;
}

export interface InvoiceItem {
  description: string;
  quantity: number;
  // FIX: Renamed unitPrice to unit_price to match database schema.
  unit_price: number;
  total: number;
}

export interface Invoice {
  id: string;
  rental_id: string;
  issue_date: string; // ISO date string
  due_date: string; // ISO date string
  amount: number;
  status: 'paid' | 'unpaid';
  supplier: InvoiceParty;
  customer: InvoiceParty;
  items: InvoiceItem[];
  variable_symbol: string;
}

export interface Notification {
  id: number;
  message: string;
  type: 'success' | 'error';
}

export interface CustomerInvitation {
  id: string;
  created_at: string;
  status: 'pending' | 'completed';
  customer_id?: string;
}