import type {
  MonthlyElectricReading,
  WaterPumpReading,
  MonthlyRate,
  MonthlyBill,
  Payment,
  Unit,
  RenterAssignment,
} from "./types.tsx";
import * as db from "./db.tsx";

// Calculate electric used units
export const calculateElectricUsedUnits = (
  previousReading: number,
  currentReading: number
): number => {
  return currentReading - previousReading;
};

// Calculate water used units
export const calculateWaterUsedUnits = (
  previousReading: number,
  currentReading: number
): number => {
  return currentReading - previousReading;
};

// Calculate water bill per unit (distribute total among occupied units)
export const calculateWaterBillPerUnit = async (
  month: string,
  totalWaterUsed: number,
  electricUnitRate: number
): Promise<{ waterUnitsPerUnit: number; waterBillPerUnit: number }> => {
  // Get all occupied units for the month
  const allUnits = await db.getAllUnits();
  const allAssignments = await db.getAllAssignments();
  
  const occupiedUnits = allUnits.filter(unit => {
    const assignment = allAssignments.find(a => a.unit_id === unit.unit_id && a.is_active);
    return assignment !== undefined;
  });

  const occupiedCount = occupiedUnits.length;
  
  if (occupiedCount === 0) {
    return { waterUnitsPerUnit: 0, waterBillPerUnit: 0 };
  }

  const waterUnitsPerUnit = totalWaterUsed / occupiedCount;
  // Water units are now added to electric units, so no separate water bill
  const waterBillPerUnit = 0;

  return { waterUnitsPerUnit, waterBillPerUnit };
};

// Generate monthly bill for a unit
export const generateMonthlyBill = async (
  month: string,
  unitId: string
): Promise<MonthlyBill | null> => {
  // Check if unit is occupied
  const assignment = await db.getActiveAssignmentForUnit(unitId);
  if (!assignment) {
    console.log(`Unit ${unitId} is not occupied for month ${month}`);
    return null; // Empty units excluded from billing
  }

  // Get electric reading for the unit
  const electricReading = await db.getElectricReading(month, unitId);
  if (!electricReading) {
    throw new Error(`No electric reading found for unit ${unitId} in month ${month}`);
  }

  // Get water reading
  const waterReading = await db.getWaterReading(month);
  if (!waterReading) {
    throw new Error(`No water reading found for month ${month}`);
  }

  // Get monthly rates
  const rates = await db.getMonthlyRate(month);
  if (!rates) {
    throw new Error(`No rates defined for month ${month}`);
  }

  // Calculate electric bill
  const electricUnits = electricReading.used_unit;
  const electricBill = electricUnits * rates.electric_unit_rate_bdt;

  // Calculate water bill (distributed among occupied units)
  const { waterUnitsPerUnit, waterBillPerUnit } = await calculateWaterBillPerUnit(
    month,
    waterReading.total_used_unit,
    rates.electric_unit_rate_bdt
  );

  // Combine water units with electric units
  const combinedUnits = electricUnits + waterUnitsPerUnit;
  const combinedBill = combinedUnits * rates.electric_unit_rate_bdt;

  // Calculate waste bill
  const wasteBill = rates.waste_management_rate_per_unit;

  // Get previous month's due
  const previousDue = await calculatePreviousDue(month, unitId);

  // Calculate total bill amount (room rent + combined electric bill + waste bill)
  const totalBillAmount = assignment.monthly_rent + combinedBill + wasteBill;

  // Calculate total payable (combined electric+water bill instead of separate)
  const totalPayable = totalBillAmount + previousDue;

  const bill: MonthlyBill = {
    month,
    unit_id: unitId,
    rent_amount: assignment.monthly_rent,
    electric_units: combinedUnits, // Combined electric + water units
    electric_bill: combinedBill, // Bill for combined units
    water_units: waterUnitsPerUnit, // Keep for reference
    water_bill: 0, // No separate water bill
    waste_bill: wasteBill,
    previous_due: previousDue,
    total_payable: totalPayable,
  };

  return bill;
};

// Calculate previous due for a unit
export const calculatePreviousDue = async (
  currentMonth: string,
  unitId: string
): Promise<number> => {
  // Get previous month
  const [year, month] = currentMonth.split('-').map(Number);
  let prevMonth = month - 1;
  let prevYear = year;
  
  if (prevMonth === 0) {
    prevMonth = 12;
    prevYear -= 1;
  }
  
  const previousMonth = `${prevYear}-${String(prevMonth).padStart(2, '0')}`;
  
  // Get previous month's bill
  const previousBill = await db.getMonthlyBill(previousMonth, unitId);
  
  // If no previous bill exists, check if there's a baseline reading with previous_due
  if (!previousBill) {
    // This might be the first month after baseline (e.g., November 2025 after October 2025 baseline)
    // Check if there's a reading for the previous month with a previous_due value
    const previousReading = await db.getElectricReading(previousMonth, unitId);
    if (previousReading && previousReading.previous_due !== undefined) {
      return previousReading.previous_due;
    }
    
    return 0; // No previous bill and no baseline, no due
  }

  // Get all payments for previous month and unit
  const payments = await db.getPaymentsForMonthAndUnit(previousMonth, unitId);
  const totalPaid = payments.reduce((sum, p) => sum + p.amount_paid, 0);

  // Calculate unpaid amount
  const unpaidAmount = previousBill.total_payable - totalPaid;
  
  return unpaidAmount > 0 ? unpaidAmount : 0;
};

// Generate bills for all occupied units in a month
export const generateBillsForMonth = async (month: string): Promise<MonthlyBill[]> => {
  const allUnits = await db.getAllUnits();
  const bills: MonthlyBill[] = [];

  for (const unit of allUnits) {
    const bill = await generateMonthlyBill(month, unit.unit_id);
    if (bill) {
      bills.push(bill);
      await db.createMonthlyBill(bill);
    }
  }

  return bills;
};

// Get payment summary for a unit
export const getPaymentSummary = async (
  month: string,
  unitId: string
): Promise<{ totalPayable: number; totalPaid: number; remaining: number }> => {
  const bill = await db.getMonthlyBill(month, unitId);
  if (!bill) {
    return { totalPayable: 0, totalPaid: 0, remaining: 0 };
  }

  const payments = await db.getPaymentsForMonthAndUnit(month, unitId);
  const totalPaid = payments.reduce((sum, p) => sum + p.amount_paid, 0);
  const remaining = bill.total_payable - totalPaid;

  return {
    totalPayable: bill.total_payable,
    totalPaid,
    remaining: remaining > 0 ? remaining : 0,
  };
};