// Data Models for Rental Management System

export interface Unit {
  unit_id: string;
  unit_number: string;
  base_rent: number;
  status: 'Occupied' | 'Empty';
}

export interface Renter {
  renter_id: string;
  full_name: string;
  address: string;
  mobile: string;
  nid_number: string;
  number_of_members: number;
  emergency_contact_name?: string;
  emergency_contact_mobile?: string;
}

export interface RenterAssignment {
  assignment_id: string;
  unit_id: string;
  renter_id: string;
  start_month: string; // Format: YYYY-MM
  end_month?: string; // Format: YYYY-MM, nullable
  monthly_rent: number;
  is_active: boolean;
  move_in_date?: string; // ISO date string for compatibility
  move_out_date?: string; // ISO date string for compatibility
}

export interface MonthlyElectricReading {
  reading_id?: string; // Optional ID
  month: string; // Format: YYYY-MM
  unit_id: string;
  previous_reading: number;
  current_reading: number;
  units_consumed?: number; // Auto-calculated: current - previous (alias for used_unit)
  used_unit?: number; // Auto-calculated: current - previous
  collection_date?: string; // Optional collection date
  previous_due?: number; // Optional previous due amount
}

export interface WaterPumpReading {
  reading_id?: string; // Optional ID
  month: string; // Format: YYYY-MM
  previous_reading: number;
  current_reading: number;
  units_consumed?: number; // Auto-calculated: current - previous (alias for total_used_unit)
  total_used_unit?: number; // Auto-calculated: current - previous
  collection_date?: string; // Optional collection date
}

export interface MonthlyRate {
  rate_id?: string; // Optional ID
  month: string; // Format: YYYY-MM
  electric_rate?: number; // Alias for electric_unit_rate_bdt
  waste_bill?: number; // Alias for waste_management_rate_per_unit
  electric_unit_rate_bdt?: number;
  waste_management_rate_per_unit?: number;
  effective_from?: string; // Optional effective date
}

export interface MonthlyBill {
  month: string; // Format: YYYY-MM
  unit_id: string;
  rent_amount: number;
  electric_units: number;
  electric_bill: number;
  water_units: number;
  water_bill: number;
  waste_bill: number;
  previous_due: number;
  total_payable: number;
}

export interface Payment {
  payment_id: string;
  month: string; // Format: YYYY-MM
  unit_id: string;
  amount_paid: number;
  payment_date: string; // ISO date string
  notes?: string; // Optional notes field
}

export interface Expense {
  expense_id: string;
  month: string; // Format: YYYY-MM
  category: 'Gas' | 'Electric' | 'Water' | 'Waste' | 'Society' | 'Personal';
  amount: number;
}