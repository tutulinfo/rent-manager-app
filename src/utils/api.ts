// API utility functions for communicating with the backend
import { projectId, publicAnonKey } from '../../utils/supabase/info';

const BASE_URL = `https://${projectId}.supabase.co/functions/v1/make-server-ec69e160`;

// Helper to get access token from localStorage
export const getAccessToken = (): string | null => {
  return localStorage.getItem('access_token');
};

// Helper to set access token in localStorage
export const setAccessToken = (token: string): void => {
  localStorage.setItem('access_token', token);
};

// Helper to remove access token from localStorage
export const clearAccessToken = (): void => {
  localStorage.removeItem('access_token');
};

// Helper to make authenticated API calls
export const apiCall = async <T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> => {
  const token = getAccessToken();
  
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    'Authorization': token ? `Bearer ${token}` : `Bearer ${publicAnonKey}`,
    ...options.headers,
  };

  const response = await fetch(`${BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    console.error(`API Error: ${endpoint}`, errorData);
    throw new Error(errorData.error || `API request failed: ${response.statusText}`);
  }

  return response.json();
};

// ============== AUTH API ==============

export const signUp = async (email: string, password: string, name: string) => {
  return apiCall('/auth/signup', {
    method: 'POST',
    body: JSON.stringify({ email, password, name }),
  });
};

export const signIn = async (email: string, password: string) => {
  const response: any = await apiCall('/auth/signin', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  
  if (response.access_token) {
    setAccessToken(response.access_token);
  }
  
  return response;
};

export const signOut = () => {
  clearAccessToken();
};

// ============== UNITS API ==============

export const getUnits = async () => {
  return apiCall('/units', { method: 'GET' });
};

export const createUnit = async (unit: any) => {
  return apiCall('/units', {
    method: 'POST',
    body: JSON.stringify(unit),
  });
};

export const updateUnit = async (unit: any) => {
  return apiCall(`/units/${unit.unit_id}`, {
    method: 'PUT',
    body: JSON.stringify(unit),
  });
};

export const deleteUnit = async (unitId: string) => {
  return apiCall(`/units/${unitId}`, { method: 'DELETE' });
};

// ============== RENTERS API ==============

export const getRenters = async () => {
  return apiCall('/renters', { method: 'GET' });
};

export const createRenter = async (renter: any) => {
  return apiCall('/renters', {
    method: 'POST',
    body: JSON.stringify(renter),
  });
};

export const updateRenter = async (renter: any) => {
  return apiCall(`/renters/${renter.renter_id}`, {
    method: 'PUT',
    body: JSON.stringify(renter),
  });
};

export const deleteRenter = async (renterId: string) => {
  return apiCall(`/renters/${renterId}`, { method: 'DELETE' });
};

// ============== ASSIGNMENTS API ==============

export const getAssignments = async () => {
  return apiCall('/assignments', { method: 'GET' });
};

export const createAssignment = async (assignment: any) => {
  return apiCall('/assignments', {
    method: 'POST',
    body: JSON.stringify(assignment),
  });
};

export const updateAssignment = async (assignment: any) => {
  return apiCall(`/assignments/${assignment.assignment_id}`, {
    method: 'PUT',
    body: JSON.stringify(assignment),
  });
};

export const deleteAssignment = async (assignmentId: string) => {
  return apiCall(`/assignments/${assignmentId}`, { method: 'DELETE' });
};

// ============== ELECTRIC READINGS API ==============

export const getElectricReadings = async (month?: string) => {
  const query = month ? `?month=${month}` : '';
  return apiCall(`/electric-readings${query}`, { method: 'GET' });
};

export const createElectricReading = async (reading: any) => {
  return apiCall('/electric-readings', {
    method: 'POST',
    body: JSON.stringify(reading),
  });
};

export const updateElectricReading = async (reading: any) => {
  return apiCall(`/electric-readings/${reading.month}/${reading.unit_id}`, {
    method: 'PUT',
    body: JSON.stringify(reading),
  });
};

export const deleteElectricReading = async (month: string, unitId: string) => {
  return apiCall(`/electric-readings/${month}/${unitId}`, { method: 'DELETE' });
};

// ============== WATER READINGS API ==============

export const getWaterReadings = async () => {
  return apiCall('/water-readings', { method: 'GET' });
};

export const createWaterReading = async (reading: any) => {
  return apiCall('/water-readings', {
    method: 'POST',
    body: JSON.stringify(reading),
  });
};

export const updateWaterReading = async (reading: any) => {
  return apiCall(`/water-readings/${reading.month}`, {
    method: 'PUT',
    body: JSON.stringify(reading),
  });
};

export const deleteWaterReading = async (month: string) => {
  return apiCall(`/water-readings/${month}`, { method: 'DELETE' });
};

// ============== MONTHLY RATES API ==============

export const getMonthlyRates = async () => {
  return apiCall('/monthly-rates', { method: 'GET' });
};

export const createMonthlyRate = async (rate: any) => {
  return apiCall('/monthly-rates', {
    method: 'POST',
    body: JSON.stringify(rate),
  });
};

export const updateMonthlyRate = async (rate: any) => {
  return apiCall(`/monthly-rates/${rate.month}`, {
    method: 'PUT',
    body: JSON.stringify(rate),
  });
};

export const deleteMonthlyRate = async (month: string) => {
  return apiCall(`/monthly-rates/${month}`, { method: 'DELETE' });
};

// ============== BILLS API ==============

export const getBills = async (month?: string) => {
  const query = month ? `?month=${month}` : '';
  return apiCall(`/bills${query}`, { method: 'GET' });
};

export const generateBills = async (month: string) => {
  return apiCall('/bills/generate', {
    method: 'POST',
    body: JSON.stringify({ month }),
  });
};

export const getPaymentSummary = async (month: string, unitId: string) => {
  return apiCall(`/bills/summary/${month}/${unitId}`, { method: 'GET' });
};

// ============== PAYMENTS API ==============

export const getPayments = async (month?: string, unitId?: string) => {
  const params = new URLSearchParams();
  if (month) params.append('month', month);
  if (unitId) params.append('unitId', unitId);
  const query = params.toString() ? `?${params.toString()}` : '';
  return apiCall(`/payments${query}`, { method: 'GET' });
};

export const createPayment = async (payment: any) => {
  return apiCall('/payments', {
    method: 'POST',
    body: JSON.stringify(payment),
  });
};

export const updatePayment = async (payment: any) => {
  return apiCall(`/payments/${payment.payment_id}`, {
    method: 'PUT',
    body: JSON.stringify(payment),
  });
};

export const deletePayment = async (paymentId: string) => {
  return apiCall(`/payments/${paymentId}`, { method: 'DELETE' });
};

// ============== EXPENSES API ==============

export const getExpenses = async (month?: string) => {
  const query = month ? `?month=${month}` : '';
  return apiCall(`/expenses${query}`, { method: 'GET' });
};

export const createExpense = async (expense: any) => {
  return apiCall('/expenses', {
    method: 'POST',
    body: JSON.stringify(expense),
  });
};

export const updateExpense = async (expense: any) => {
  return apiCall(`/expenses/${expense.expense_id}`, {
    method: 'PUT',
    body: JSON.stringify(expense),
  });
};

export const deleteExpense = async (expenseId: string) => {
  return apiCall(`/expenses/${expenseId}`, { method: 'DELETE' });
};
