// Frontend types matching backend data models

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
}

export interface MonthlyElectricReading {
  month: string; // Format: YYYY-MM
  unit_id: string;
  previous_reading: number;
  current_reading: number;
  used_unit: number; // Auto-calculated: current - previous
}

export interface WaterPumpReading {
  month: string; // Format: YYYY-MM
  previous_reading: number;
  current_reading: number;
  total_used_unit: number; // Auto-calculated: current - previous
}

export interface MonthlyRate {
  month: string; // Format: YYYY-MM
  electric_unit_rate_bdt: number;
  waste_management_rate_per_unit: number;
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
}

export interface Expense {
  expense_id: string;
  month: string; // Format: YYYY-MM
  category: 'Gas' | 'Electric' | 'Water' | 'Waste' | 'Society' | 'Personal';
  amount: number;
}

// API Response types
export interface ApiResponse<T> {
  success?: boolean;
  error?: string;
  details?: string;
}

export interface UnitsResponse extends ApiResponse<Unit[]> {
  units: Unit[];
}

export interface RentersResponse extends ApiResponse<Renter[]> {
  renters: Renter[];
}

export interface AssignmentsResponse extends ApiResponse<RenterAssignment[]> {
  assignments: RenterAssignment[];
}

export interface ElectricReadingsResponse extends ApiResponse<MonthlyElectricReading[]> {
  readings: MonthlyElectricReading[];
}

export interface WaterReadingsResponse extends ApiResponse<WaterPumpReading[]> {
  readings: WaterPumpReading[];
}

export interface MonthlyRatesResponse extends ApiResponse<MonthlyRate[]> {
  rates: MonthlyRate[];
}

export interface BillsResponse extends ApiResponse<MonthlyBill[]> {
  bills: MonthlyBill[];
}

export interface PaymentsResponse extends ApiResponse<Payment[]> {
  payments: Payment[];
}

export interface ExpensesResponse extends ApiResponse<Expense[]> {
  expenses: Expense[];
}

export interface PaymentSummary {
  totalPayable: number;
  totalPaid: number;
  remaining: number;
}

export interface PaymentSummaryResponse extends ApiResponse<PaymentSummary> {
  summary: PaymentSummary;
}

export interface AuthResponse extends ApiResponse<any> {
  access_token?: string;
  user?: any;
}
