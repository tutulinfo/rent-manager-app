import * as kv from "./kv_store.tsx";
import type {
  Unit,
  Renter,
  RenterAssignment,
  MonthlyElectricReading,
  WaterPumpReading,
  MonthlyRate,
  MonthlyBill,
  Payment,
  Expense,
} from "./types.tsx";

// Key prefixes for different data types
export const PREFIXES = {
  UNIT: 'unit:',
  RENTER: 'renter:',
  ASSIGNMENT: 'assignment:',
  ELECTRIC_READING: 'electric:',
  WATER_READING: 'water:',
  MONTHLY_RATE: 'rate:',
  MONTHLY_BILL: 'bill:',
  PAYMENT: 'payment:',
  EXPENSE: 'expense:',
};

// ============== UNITS ==============
export const createUnit = async (unit: Unit): Promise<void> => {
  await kv.set(`${PREFIXES.UNIT}${unit.unit_id}`, unit);
};

export const getUnit = async (unitId: string): Promise<Unit | null> => {
  return await kv.get<Unit>(`${PREFIXES.UNIT}${unitId}`);
};

export const getAllUnits = async (): Promise<Unit[]> => {
  return await kv.getByPrefix<Unit>(PREFIXES.UNIT);
};

export const updateUnit = async (unit: Unit): Promise<void> => {
  await kv.set(`${PREFIXES.UNIT}${unit.unit_id}`, unit);
};

export const deleteUnit = async (unitId: string): Promise<void> => {
  await kv.del(`${PREFIXES.UNIT}${unitId}`);
};

// ============== RENTERS ==============
export const createRenter = async (renter: Renter): Promise<void> => {
  await kv.set(`${PREFIXES.RENTER}${renter.renter_id}`, renter);
};

export const getRenter = async (renterId: string): Promise<Renter | null> => {
  return await kv.get<Renter>(`${PREFIXES.RENTER}${renterId}`);
};

export const getAllRenters = async (): Promise<Renter[]> => {
  return await kv.getByPrefix<Renter>(PREFIXES.RENTER);
};

export const updateRenter = async (renter: Renter): Promise<void> => {
  await kv.set(`${PREFIXES.RENTER}${renter.renter_id}`, renter);
};

export const deleteRenter = async (renterId: string): Promise<void> => {
  await kv.del(`${PREFIXES.RENTER}${renterId}`);
};

// ============== RENTER ASSIGNMENTS ==============
export const createAssignment = async (assignment: RenterAssignment): Promise<void> => {
  await kv.set(`${PREFIXES.ASSIGNMENT}${assignment.assignment_id}`, assignment);
};

export const getAssignment = async (assignmentId: string): Promise<RenterAssignment | null> => {
  return await kv.get<RenterAssignment>(`${PREFIXES.ASSIGNMENT}${assignmentId}`);
};

export const getAllAssignments = async (): Promise<RenterAssignment[]> => {
  return await kv.getByPrefix<RenterAssignment>(PREFIXES.ASSIGNMENT);
};

export const getActiveAssignmentForUnit = async (unitId: string): Promise<RenterAssignment | null> => {
  const assignments = await getAllAssignments();
  return assignments.find(a => a.unit_id === unitId && a.is_active) || null;
};

export const updateAssignment = async (assignment: RenterAssignment): Promise<void> => {
  await kv.set(`${PREFIXES.ASSIGNMENT}${assignment.assignment_id}`, assignment);
};

export const deleteAssignment = async (assignmentId: string): Promise<void> => {
  await kv.del(`${PREFIXES.ASSIGNMENT}${assignmentId}`);
};

// ============== ELECTRIC READINGS ==============
export const createElectricReading = async (reading: MonthlyElectricReading): Promise<void> => {
  const key = `${PREFIXES.ELECTRIC_READING}${reading.month}:${reading.unit_id}`;
  await kv.set(key, reading);
};

export const getElectricReading = async (month: string, unitId: string): Promise<MonthlyElectricReading | null> => {
  const key = `${PREFIXES.ELECTRIC_READING}${month}:${unitId}`;
  return await kv.get<MonthlyElectricReading>(key);
};

export const getAllElectricReadings = async (): Promise<MonthlyElectricReading[]> => {
  return await kv.getByPrefix<MonthlyElectricReading>(PREFIXES.ELECTRIC_READING);
};

export const getElectricReadingsForMonth = async (month: string): Promise<MonthlyElectricReading[]> => {
  const allReadings = await getAllElectricReadings();
  return allReadings.filter(r => r.month === month);
};

export const updateElectricReading = async (reading: MonthlyElectricReading): Promise<void> => {
  const key = `${PREFIXES.ELECTRIC_READING}${reading.month}:${reading.unit_id}`;
  await kv.set(key, reading);
};

export const deleteElectricReading = async (month: string, unitId: string): Promise<void> => {
  const key = `${PREFIXES.ELECTRIC_READING}${month}:${unitId}`;
  await kv.del(key);
};

// ============== WATER PUMP READINGS ==============
export const createWaterReading = async (reading: WaterPumpReading): Promise<void> => {
  await kv.set(`${PREFIXES.WATER_READING}${reading.month}`, reading);
};

export const getWaterReading = async (month: string): Promise<WaterPumpReading | null> => {
  return await kv.get<WaterPumpReading>(`${PREFIXES.WATER_READING}${month}`);
};

export const getAllWaterReadings = async (): Promise<WaterPumpReading[]> => {
  return await kv.getByPrefix<WaterPumpReading>(PREFIXES.WATER_READING);
};

export const updateWaterReading = async (reading: WaterPumpReading): Promise<void> => {
  await kv.set(`${PREFIXES.WATER_READING}${reading.month}`, reading);
};

export const deleteWaterReading = async (month: string): Promise<void> => {
  await kv.del(`${PREFIXES.WATER_READING}${month}`);
};

// ============== MONTHLY RATES ==============
export const createMonthlyRate = async (rate: MonthlyRate): Promise<void> => {
  await kv.set(`${PREFIXES.MONTHLY_RATE}${rate.month}`, rate);
};

export const getMonthlyRate = async (month: string): Promise<MonthlyRate | null> => {
  return await kv.get<MonthlyRate>(`${PREFIXES.MONTHLY_RATE}${month}`);
};

export const getAllMonthlyRates = async (): Promise<MonthlyRate[]> => {
  return await kv.getByPrefix<MonthlyRate>(PREFIXES.MONTHLY_RATE);
};

export const updateMonthlyRate = async (rate: MonthlyRate): Promise<void> => {
  await kv.set(`${PREFIXES.MONTHLY_RATE}${rate.month}`, rate);
};

export const deleteMonthlyRate = async (month: string): Promise<void> => {
  await kv.del(`${PREFIXES.MONTHLY_RATE}${month}`);
};

// ============== MONTHLY BILLS ==============
export const createMonthlyBill = async (bill: MonthlyBill): Promise<void> => {
  const key = `${PREFIXES.MONTHLY_BILL}${bill.month}:${bill.unit_id}`;
  await kv.set(key, bill);
};

export const getMonthlyBill = async (month: string, unitId: string): Promise<MonthlyBill | null> => {
  const key = `${PREFIXES.MONTHLY_BILL}${month}:${unitId}`;
  return await kv.get<MonthlyBill>(key);
};

export const getAllMonthlyBills = async (): Promise<MonthlyBill[]> => {
  return await kv.getByPrefix<MonthlyBill>(PREFIXES.MONTHLY_BILL);
};

export const getBillsForMonth = async (month: string): Promise<MonthlyBill[]> => {
  const allBills = await getAllMonthlyBills();
  return allBills.filter(b => b.month === month);
};

export const updateMonthlyBill = async (bill: MonthlyBill): Promise<void> => {
  const key = `${PREFIXES.MONTHLY_BILL}${bill.month}:${bill.unit_id}`;
  await kv.set(key, bill);
};

export const deleteMonthlyBill = async (month: string, unitId: string): Promise<void> => {
  const key = `${PREFIXES.MONTHLY_BILL}${month}:${unitId}`;
  await kv.del(key);
};

// ============== PAYMENTS ==============
export const createPayment = async (payment: Payment): Promise<void> => {
  await kv.set(`${PREFIXES.PAYMENT}${payment.payment_id}`, payment);
};

export const getPayment = async (paymentId: string): Promise<Payment | null> => {
  return await kv.get<Payment>(`${PREFIXES.PAYMENT}${paymentId}`);
};

export const getAllPayments = async (): Promise<Payment[]> => {
  return await kv.getByPrefix<Payment>(PREFIXES.PAYMENT);
};

export const getPaymentsForMonthAndUnit = async (month: string, unitId: string): Promise<Payment[]> => {
  const allPayments = await getAllPayments();
  return allPayments.filter(p => p.month === month && p.unit_id === unitId);
};

export const updatePayment = async (payment: Payment): Promise<void> => {
  await kv.set(`${PREFIXES.PAYMENT}${payment.payment_id}`, payment);
};

export const deletePayment = async (paymentId: string): Promise<void> => {
  await kv.del(`${PREFIXES.PAYMENT}${paymentId}`);
};

// ============== EXPENSES ==============
export const createExpense = async (expense: Expense): Promise<void> => {
  await kv.set(`${PREFIXES.EXPENSE}${expense.expense_id}`, expense);
};

export const getExpense = async (expenseId: string): Promise<Expense | null> => {
  return await kv.get<Expense>(`${PREFIXES.EXPENSE}${expenseId}`);
};

export const getAllExpenses = async (): Promise<Expense[]> => {
  return await kv.getByPrefix<Expense>(PREFIXES.EXPENSE);
};

export const getExpensesForMonth = async (month: string): Promise<Expense[]> => {
  const allExpenses = await getAllExpenses();
  return allExpenses.filter(e => e.month === month);
};

export const updateExpense = async (expense: Expense): Promise<void> => {
  await kv.set(`${PREFIXES.EXPENSE}${expense.expense_id}`, expense);
};

export const deleteExpense = async (expenseId: string): Promise<void> => {
  await kv.del(`${PREFIXES.EXPENSE}${expenseId}`);
};
