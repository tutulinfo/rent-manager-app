import { Hono } from "npm:hono";
import { cors } from "npm:hono/cors";
import { logger } from "npm:hono/logger";
import * as kv from "./kv_store.tsx";
import * as db from "./db.tsx";
import * as calc from "./calculations.tsx";
import { requireAuth, signUpOwner, getSupabaseClient } from "./auth.tsx";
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

const app = new Hono();

// Enable logger
app.use('*', logger(console.log));

// Enable CORS for all routes and methods
app.use(
  "/*",
  cors({
    origin: "*",
    allowHeaders: ["Content-Type", "Authorization"],
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    exposeHeaders: ["Content-Length"],
    maxAge: 600,
  }),
);

// Health check endpoint
app.get("/make-server-ec69e160/health", (c) => {
  return c.json({ status: "ok" });
});

// Debug endpoint to check environment variables
app.get("/make-server-ec69e160/debug/env", (c) => {
  const envVars = Deno.env.toObject();
  return c.json({ 
    hasSupabaseUrl: !!envVars.SUPABASE_URL,
    hasAnonKey: !!envVars.SUPABASE_ANON_KEY,
    hasServiceRoleKey: !!envVars.SUPABASE_SERVICE_ROLE_KEY,
    availableKeys: Object.keys(envVars).filter(k => k.includes('SUPABASE'))
  });
});

// ============== AUTHENTICATION ROUTES ==============

// Create owner account (one-time setup)
app.post("/make-server-ec69e160/signup", async (c) => {
  try {
    const { email, password, name } = await c.req.json();
    
    if (!email || !password) {
      return c.json({ error: 'Email and password are required' }, 400);
    }

    const data = await signUpOwner(email, password, name || 'Owner');
    
    return c.json({ 
      message: 'Owner account created successfully',
      user: data.user 
    });
  } catch (error: any) {
    console.error('Signup error:', error);
    return c.json({ 
      error: 'Failed to create owner account',
      details: error.message 
    }, 500);
  }
});

// ============== INITIALIZATION ROUTE ==============

// Initialize database with October 2025 baseline data
app.post("/make-server-ec69e160/initialize", async (c) => {
  try {
    console.log('=== Starting October 2025 Baseline Initialization ===');
    
    // October 2025 baseline data (collected on 2025-11-01)
    const octoberData = [
      { unitNum: 1, reading: 3840, rent: 0, previousDue: 0, renterName: "মালেক সাহেব", mobile: "01711111111" },
      { unitNum: 2, reading: 10466, rent: 2800, previousDue: 0, renterName: "রহিম আলী", mobile: "01722222222" },
      { unitNum: 3, reading: 7191, rent: 2600, previousDue: 0, renterName: "করিম মিয়া", mobile: "01733333333" },
      { unitNum: 4, reading: 4251, rent: 2800, previousDue: 0, renterName: "আব্দুল কাদের", mobile: "01744444444" },
      { unitNum: 5, reading: 10211, rent: 4500, previousDue: 20940, renterName: "হাসান আলী", mobile: "01755555555" },
      { unitNum: 6, reading: 9583, rent: 4200, previousDue: 0, renterName: "জামাল উদ্দিন", mobile: "01766666666" },
      { unitNum: 7, reading: 7385, rent: 4000, previousDue: 4935, renterName: "রফিক মিয়া", mobile: "01777777777" },
      { unitNum: 8, reading: 10679, rent: 4000, previousDue: 5151, renterName: "সালাম হোসেন", mobile: "01788888888" },
      { unitNum: 9, reading: 8739, rent: 4000, previousDue: 260, renterName: "আমিন মিয়া", mobile: "01799999999" },
      { unitNum: 10, reading: 9117, rent: 4000, previousDue: 6762, renterName: "বাবুল আক্তার", mobile: "01800000000" },
      { unitNum: 11, reading: 10153, rent: 4500, previousDue: 0, renterName: "শফিক আহমেদ", mobile: "01811111111" },
      { unitNum: 12, reading: 6006, rent: 4000, previousDue: 0, renterName: "নূরুল ইসলাম", mobile: "01822222222" },
      { unitNum: 13, reading: 6881, rent: 4000, previousDue: 18528, renterName: "মনির হোসেন", mobile: "01833333333" },
      { unitNum: 14, reading: 9996, rent: 4500, previousDue: 26680, renterName: "জাহিদ হাসান", mobile: "01844444444" },
      { unitNum: 15, reading: 10636, rent: 6000, previousDue: 11022, renterName: "রাশেদ আলী", mobile: "01855555555" },
      { unitNum: 16, reading: 20509, rent: 3800, previousDue: 0, renterName: "শাহীন মিয়া", mobile: "01866666666" },
      { unitNum: 17, reading: 13539, rent: 4000, previousDue: 3769, renterName: "আলমগীর হোসেন", mobile: "01877777777" },
      { unitNum: 18, reading: 0, rent: 0, previousDue: 0, renterName: "", mobile: "" }, // Empty unit
    ];
    
    const waterReading = 10709; // October 2025 water meter reading
    const collectionDate = "2025-11-01"; // Collected on November 1
    const month = "2025-10"; // October 2025
    
    // Create units and rentees
    for (const data of octoberData) {
      const unitId = `unit-${String(data.unitNum).padStart(2, '0')}`;
      
      console.log(`Creating Unit ${data.unitNum}...`);
      
      // Create unit
      await db.createUnit({
        unit_id: unitId,
        unit_number: String(data.unitNum),
        base_rent: data.rent,
        status: data.unitNum === 18 ? 'Empty' : 'Occupied',
      });
      
      // Create renter and assignment for occupied units (1-17)
      if (data.unitNum !== 18) {
        const renterId = `renter-${String(data.unitNum).padStart(2, '0')}`;
        
        // Create renter
        await db.createRenter({
          renter_id: renterId,
          full_name: data.renterName,
          address: `ঢাকা, বাংলাদেশ`,
          mobile: data.mobile,
          nid_number: `1234567890${String(data.unitNum).padStart(2, '0')}`,
          number_of_members: 3,
          emergency_contact_name: `জরুরী যোগাযোগ ${data.unitNum}`,
          emergency_contact_mobile: `0188888${String(data.unitNum).padStart(4, '0')}`,
        });
        
        // Create assignment
        await db.createAssignment({
          assignment_id: `assignment-${String(data.unitNum).padStart(2, '0')}`,
          unit_id: unitId,
          renter_id: renterId,
          monthly_rent: data.rent,
          move_in_date: '2024-01-01',
          is_active: true,
        });
        
        // Create October electric reading (baseline - no bill calculation)
        await db.createElectricReading({
          reading_id: `reading-oct-${unitId}`,
          unit_id: unitId,
          month: month,
          current_reading: data.reading,
          previous_reading: 0, // Unknown previous reading
          units_consumed: 0, // Will be calculated when next month's reading is entered
          collection_date: collectionDate,
          previous_due: data.previousDue,
        });
      }
    }
    
    // Create water meter reading for October
    await db.createWaterReading({
      reading_id: `water-reading-oct`,
      month: month,
      current_reading: waterReading,
      previous_reading: 0, // Unknown previous reading
      units_consumed: 0, // Will be calculated when next month's reading is entered
      collection_date: collectionDate,
    });
    
    // Create default monthly rate for future use
    await db.createMonthlyRate({
      rate_id: `rate-2025-11`,
      month: '2025-11', // For November onwards
      electric_rate: 6.5,
      waste_bill: 150,
      effective_from: '2025-11-01',
    });
    
    console.log('✅ October 2025 baseline data created successfully');
    
    return c.json({ 
      success: true, 
      message: 'October 2025 baseline initialized - 17 units with rentees, 1 empty unit',
      details: {
        units: 18,
        renters: 17,
        octoberReadings: 17,
        waterReading: waterReading,
        collectionDate: collectionDate,
        note: 'October is baseline only. November bills will be calculated when December readings are entered.'
      }
    });
  } catch (error) {
    console.log('Error initializing baseline data:', error);
    return c.json({ error: 'Failed to initialize baseline data', details: String(error) }, 500);
  }
});

// ============== DATABASE RESET ROUTE ==============

// Complete database reset - Delete ALL data
app.post("/make-server-ec69e160/reset", async (c) => {
  try {
    console.log('=== Starting Complete Database Reset ===');
    
    let deletedCount = 0;

    // Delete all data from all tables
    const allUnits = await db.getAllUnits();
    const allRenters = await db.getAllRenters();
    const allAssignments = await db.getAllAssignments();
    const allReadings = await db.getAllElectricReadings();
    const allWaterReadings = await db.getAllWaterReadings();
    const allRates = await db.getAllMonthlyRates();
    const allBills = await db.getAllBills();
    const allPayments = await db.getAllPayments();
    const allExpenses = await db.getAllExpenses();

    console.log(`Found ${allUnits.length} units, ${allRenters.length} renters, ${allReadings.length} readings, ${allBills.length} bills, ${allPayments.length} payments`);

    // Delete everything in order
    for (const payment of allPayments) {
      await db.deletePayment(payment.payment_id);
      deletedCount++;
    }
    
    for (const bill of allBills) {
      await db.deleteBill(bill.month, bill.unit_id);
      deletedCount++;
    }
    
    for (const expense of allExpenses) {
      await db.deleteExpense(expense.expense_id);
      deletedCount++;
    }
    
    for (const reading of allReadings) {
      await db.deleteElectricReading(reading.month, reading.unit_id);
      deletedCount++;
    }
    
    for (const waterReading of allWaterReadings) {
      await db.deleteWaterReading(waterReading.month);
      deletedCount++;
    }
    
    for (const rate of allRates) {
      await db.deleteMonthlyRate(rate.month);
      deletedCount++;
    }
    
    for (const assignment of allAssignments) {
      await db.deleteAssignment(assignment.assignment_id);
      deletedCount++;
    }
    
    for (const renter of allRenters) {
      await db.deleteRenter(renter.renter_id);
      deletedCount++;
    }
    
    for (const unit of allUnits) {
      await db.deleteUnit(unit.unit_id);
      deletedCount++;
    }

    console.log(`✅ Database reset complete. Deleted ${deletedCount} records.`);

    return c.json({ 
      success: true, 
      message: `Complete database reset. Deleted ${deletedCount} records. Database is now empty.`,
      deletedCount 
    });
  } catch (error) {
    console.log('Error resetting database:', error);
    return c.json({ error: 'Failed to reset database', details: String(error) }, 500);
  }
});

// ============== UNIT ROUTES ==============

app.get("/make-server-ec69e160/units", requireAuth, async (c) => {
  try {
    const units = await db.getAllUnits();
    return c.json({ units });
  } catch (error) {
    console.log('Error fetching units:', error);
    return c.json({ error: 'Failed to fetch units', details: String(error) }, 500);
  }
});

app.get("/make-server-ec69e160/units/:id", requireAuth, async (c) => {
  try {
    const id = c.req.param('id');
    const units = await db.getAllUnits();
    const unit = units.find(u => u.unit_id === id);
    if (!unit) {
      return c.json({ error: 'Unit not found' }, 404);
    }
    return c.json({ unit });
  } catch (error) {
    console.log('Error fetching unit:', error);
    return c.json({ error: 'Failed to fetch unit', details: String(error) }, 500);
  }
});

app.post("/make-server-ec69e160/units", requireAuth, async (c) => {
  try {
    const unit: Unit = await c.req.json();
    await db.createUnit(unit);
    return c.json({ success: true, unit });
  } catch (error) {
    console.log('Error creating unit:', error);
    return c.json({ error: 'Failed to create unit', details: String(error) }, 500);
  }
});

app.put("/make-server-ec69e160/units/:id", requireAuth, async (c) => {
  try {
    const unit: Unit = await c.req.json();
    await db.updateUnit(unit);
    return c.json({ success: true, unit });
  } catch (error) {
    console.log('Error updating unit:', error);
    return c.json({ error: 'Failed to update unit', details: String(error) }, 500);
  }
});

app.delete("/make-server-ec69e160/units/:id", requireAuth, async (c) => {
  try {
    const id = c.req.param('id');
    await db.deleteUnit(id);
    return c.json({ success: true });
  } catch (error) {
    console.log('Error deleting unit:', error);
    return c.json({ error: 'Failed to delete unit', details: String(error) }, 500);
  }
});

// ============== RENTER ROUTES ==============

app.get("/make-server-ec69e160/renters", requireAuth, async (c) => {
  try {
    const renters = await db.getAllRenters();
    return c.json({ renters });
  } catch (error) {
    console.log('Error fetching renters:', error);
    return c.json({ error: 'Failed to fetch renters', details: String(error) }, 500);
  }
});

app.post("/make-server-ec69e160/renters", requireAuth, async (c) => {
  try {
    const renter: Renter = await c.req.json();
    await db.createRenter(renter);
    return c.json({ success: true, renter });
  } catch (error) {
    console.log('Error creating renter:', error);
    return c.json({ error: 'Failed to create renter', details: String(error) }, 500);
  }
});

app.put("/make-server-ec69e160/renters/:id", requireAuth, async (c) => {
  try {
    const renter: Renter = await c.req.json();
    await db.updateRenter(renter);
    return c.json({ success: true, renter });
  } catch (error) {
    console.log('Error updating renter:', error);
    return c.json({ error: 'Failed to update renter', details: String(error) }, 500);
  }
});

app.delete("/make-server-ec69e160/renters/:id", requireAuth, async (c) => {
  try {
    const id = c.req.param('id');
    await db.deleteRenter(id);
    return c.json({ success: true });
  } catch (error) {
    console.log('Error deleting renter:', error);
    return c.json({ error: 'Failed to delete renter', details: String(error) }, 500);
  }
});

// ============== ASSIGNMENT ROUTES ==============

app.get("/make-server-ec69e160/assignments", requireAuth, async (c) => {
  try {
    const assignments = await db.getAllAssignments();
    return c.json({ assignments });
  } catch (error) {
    console.log('Error fetching assignments:', error);
    return c.json({ error: 'Failed to fetch assignments', details: String(error) }, 500);
  }
});

app.post("/make-server-ec69e160/assignments", requireAuth, async (c) => {
  try {
    const assignment: RenterAssignment = await c.req.json();
    await db.createAssignment(assignment);
    return c.json({ success: true, assignment });
  } catch (error) {
    console.log('Error creating assignment:', error);
    return c.json({ error: 'Failed to create assignment', details: String(error) }, 500);
  }
});

app.put("/make-server-ec69e160/assignments/:id", requireAuth, async (c) => {
  try {
    const assignment: RenterAssignment = await c.req.json();
    await db.updateAssignment(assignment);
    return c.json({ success: true, assignment });
  } catch (error) {
    console.log('Error updating assignment:', error);
    return c.json({ error: 'Failed to update assignment', details: String(error) }, 500);
  }
});

app.delete("/make-server-ec69e160/assignments/:id", requireAuth, async (c) => {
  try {
    const id = c.req.param('id');
    await db.deleteAssignment(id);
    return c.json({ success: true });
  } catch (error) {
    console.log('Error deleting assignment:', error);
    return c.json({ error: 'Failed to delete assignment', details: String(error) }, 500);
  }
});

// ============== ELECTRIC READING ROUTES ==============

app.get("/make-server-ec69e160/electric-readings", requireAuth, async (c) => {
  try {
    const month = c.req.query('month');
    if (month) {
      const readings = await db.getElectricReadingsForMonth(month);
      return c.json({ readings });
    } else {
      const readings = await db.getAllElectricReadings();
      return c.json({ readings });
    }
  } catch (error) {
    console.log('Error fetching electric readings:', error);
    return c.json({ error: 'Failed to fetch electric readings', details: String(error) }, 500);
  }
});

app.post("/make-server-ec69e160/electric-readings", requireAuth, async (c) => {
  try {
    const data = await c.req.json();
    const reading: MonthlyElectricReading = {
      ...data,
      used_unit: calc.calculateElectricUsedUnits(data.previous_reading, data.current_reading),
    };
    await db.createElectricReading(reading);
    return c.json({ success: true, reading });
  } catch (error) {
    console.log('Error creating electric reading:', error);
    return c.json({ error: 'Failed to create electric reading', details: String(error) }, 500);
  }
});

app.put("/make-server-ec69e160/electric-readings/:month/:unitId", requireAuth, async (c) => {
  try {
    const data = await c.req.json();
    const reading: MonthlyElectricReading = {
      ...data,
      used_unit: calc.calculateElectricUsedUnits(data.previous_reading, data.current_reading),
    };
    await db.updateElectricReading(reading);
    return c.json({ success: true, reading });
  } catch (error) {
    console.log('Error updating electric reading:', error);
    return c.json({ error: 'Failed to update electric reading', details: String(error) }, 500);
  }
});

app.delete("/make-server-ec69e160/electric-readings/:month/:unitId", requireAuth, async (c) => {
  try {
    const month = c.req.param('month');
    const unitId = c.req.param('unitId');
    await db.deleteElectricReading(month, unitId);
    return c.json({ success: true });
  } catch (error) {
    console.log('Error deleting electric reading:', error);
    return c.json({ error: 'Failed to delete electric reading', details: String(error) }, 500);
  }
});

// ============== WATER READING ROUTES ==============

app.get("/make-server-ec69e160/water-readings", requireAuth, async (c) => {
  try {
    const readings = await db.getAllWaterReadings();
    return c.json({ readings });
  } catch (error) {
    console.log('Error fetching water readings:', error);
    return c.json({ error: 'Failed to fetch water readings', details: String(error) }, 500);
  }
});

app.post("/make-server-ec69e160/water-readings", requireAuth, async (c) => {
  try {
    const data = await c.req.json();
    const reading: WaterPumpReading = {
      ...data,
      total_used_unit: calc.calculateWaterUsedUnits(data.previous_reading, data.current_reading),
    };
    await db.createWaterReading(reading);
    return c.json({ success: true, reading });
  } catch (error) {
    console.log('Error creating water reading:', error);
    return c.json({ error: 'Failed to create water reading', details: String(error) }, 500);
  }
});

app.put("/make-server-ec69e160/water-readings/:month", requireAuth, async (c) => {
  try {
    const data = await c.req.json();
    const reading: WaterPumpReading = {
      ...data,
      total_used_unit: calc.calculateWaterUsedUnits(data.previous_reading, data.current_reading),
    };
    await db.updateWaterReading(reading);
    return c.json({ success: true, reading });
  } catch (error) {
    console.log('Error updating water reading:', error);
    return c.json({ error: 'Failed to update water reading', details: String(error) }, 500);
  }
});

app.delete("/make-server-ec69e160/water-readings/:month", requireAuth, async (c) => {
  try {
    const month = c.req.param('month');
    await db.deleteWaterReading(month);
    return c.json({ success: true });
  } catch (error) {
    console.log('Error deleting water reading:', error);
    return c.json({ error: 'Failed to delete water reading', details: String(error) }, 500);
  }
});

// ============== MONTHLY RATE ROUTES ==============

app.get("/make-server-ec69e160/monthly-rates", requireAuth, async (c) => {
  try {
    const rates = await db.getAllMonthlyRates();
    return c.json({ rates });
  } catch (error) {
    console.log('Error fetching monthly rates:', error);
    return c.json({ error: 'Failed to fetch monthly rates', details: String(error) }, 500);
  }
});

app.post("/make-server-ec69e160/monthly-rates", requireAuth, async (c) => {
  try {
    const rate: MonthlyRate = await c.req.json();
    await db.createMonthlyRate(rate);
    return c.json({ success: true, rate });
  } catch (error) {
    console.log('Error creating monthly rate:', error);
    return c.json({ error: 'Failed to create monthly rate', details: String(error) }, 500);
  }
});

app.put("/make-server-ec69e160/monthly-rates/:month", requireAuth, async (c) => {
  try {
    const rate: MonthlyRate = await c.req.json();
    await db.updateMonthlyRate(rate);
    return c.json({ success: true, rate });
  } catch (error) {
    console.log('Error updating monthly rate:', error);
    return c.json({ error: 'Failed to update monthly rate', details: String(error) }, 500);
  }
});

app.delete("/make-server-ec69e160/monthly-rates/:month", requireAuth, async (c) => {
  try {
    const month = c.req.param('month');
    await db.deleteMonthlyRate(month);
    return c.json({ success: true });
  } catch (error) {
    console.log('Error deleting monthly rate:', error);
    return c.json({ error: 'Failed to delete monthly rate', details: String(error) }, 500);
  }
});

// Get latest rate for a month (with carry-forward logic)
app.get("/make-server-ec69e160/monthly-rates/latest/:month", requireAuth, async (c) => {
  try {
    const month = c.req.param('month');
    
    // Try to get rate for the specific month
    let rate = await db.getMonthlyRate(month);
    
    // If not found, get the most recent rate before this month
    if (!rate) {
      const allRates = await db.getAllMonthlyRates();
      
      // Filter rates that are before or equal to the requested month
      const previousRates = allRates
        .filter(r => r.month <= month)
        .sort((a, b) => b.month.localeCompare(a.month));
      
      if (previousRates.length > 0) {
        // Use the most recent previous rate as default
        rate = {
          month: month,
          electric_unit_rate_bdt: previousRates[0].electric_unit_rate_bdt,
          waste_management_rate_per_unit: previousRates[0].waste_management_rate_per_unit,
        };
      } else {
        // No previous rates, use system defaults
        rate = {
          month: month,
          electric_unit_rate_bdt: 9,
          waste_management_rate_per_unit: 80,
        };
      }
    }
    
    return c.json({ rate });
  } catch (error) {
    console.log('Error fetching latest monthly rate:', error);
    return c.json({ error: 'Failed to fetch latest monthly rate', details: String(error) }, 500);
  }
});

// ============== BILL ROUTES ==============

app.get("/make-server-ec69e160/bills", requireAuth, async (c) => {
  try {
    const month = c.req.query('month');
    if (month) {
      const bills = await db.getBillsForMonth(month);
      return c.json({ bills });
    } else {
      const bills = await db.getAllMonthlyBills();
      return c.json({ bills });
    }
  } catch (error) {
    console.log('Error fetching bills:', error);
    return c.json({ error: 'Failed to fetch bills', details: String(error) }, 500);
  }
});

// Generate bills for a month
app.post("/make-server-ec69e160/bills/generate", requireAuth, async (c) => {
  try {
    const { month } = await c.req.json();
    if (!month) {
      return c.json({ error: 'Month is required' }, 400);
    }
    
    const bills = await calc.generateBillsForMonth(month);
    return c.json({ success: true, bills, count: bills.length });
  } catch (error) {
    console.log('Error generating bills:', error);
    return c.json({ error: 'Failed to generate bills', details: String(error) }, 500);
  }
});

// Get payment summary for a unit
app.get("/make-server-ec69e160/bills/summary/:month/:unitId", requireAuth, async (c) => {
  try {
    const month = c.req.param('month');
    const unitId = c.req.param('unitId');
    const summary = await calc.getPaymentSummary(month, unitId);
    return c.json({ summary });
  } catch (error) {
    console.log('Error fetching payment summary:', error);
    return c.json({ error: 'Failed to fetch payment summary', details: String(error) }, 500);
  }
});

// Get available months (months that have bills/readings)
app.get("/make-server-ec69e160/available-months", requireAuth, async (c) => {
  try {
    const allBills = await db.getAllMonthlyBills();
    const allReadings = await db.getAllElectricReadings();
    
    // Get unique months from bills and readings
    const monthsSet = new Set<string>();
    allBills.forEach(bill => monthsSet.add(bill.month));
    allReadings.forEach(reading => monthsSet.add(reading.month));
    
    // Convert to array and sort in descending order (newest first)
    const months = Array.from(monthsSet).sort((a, b) => b.localeCompare(a));
    
    return c.json({ months });
  } catch (error) {
    console.log('Error fetching available months:', error);
    return c.json({ error: 'Failed to fetch available months', details: String(error) }, 500);
  }
});

// ============== PAYMENT ROUTES ==============

app.get("/make-server-ec69e160/payments", requireAuth, async (c) => {
  try {
    const month = c.req.query('month');
    const unitId = c.req.query('unitId');
    
    if (month && unitId) {
      const payments = await db.getPaymentsForMonthAndUnit(month, unitId);
      return c.json({ payments });
    } else {
      const payments = await db.getAllPayments();
      return c.json({ payments });
    }
  } catch (error) {
    console.log('Error fetching payments:', error);
    return c.json({ error: 'Failed to fetch payments', details: String(error) }, 500);
  }
});

app.post("/make-server-ec69e160/payments", requireAuth, async (c) => {
  try {
    const payment: Payment = await c.req.json();
    await db.createPayment(payment);
    return c.json({ success: true, payment });
  } catch (error) {
    console.log('Error creating payment:', error);
    return c.json({ error: 'Failed to create payment', details: String(error) }, 500);
  }
});

app.put("/make-server-ec69e160/payments/:id", requireAuth, async (c) => {
  try {
    const payment: Payment = await c.req.json();
    await db.updatePayment(payment);
    return c.json({ success: true, payment });
  } catch (error) {
    console.log('Error updating payment:', error);
    return c.json({ error: 'Failed to update payment', details: String(error) }, 500);
  }
});

app.delete("/make-server-ec69e160/payments/:id", requireAuth, async (c) => {
  try {
    const id = c.req.param('id');
    await db.deletePayment(id);
    return c.json({ success: true });
  } catch (error) {
    console.log('Error deleting payment:', error);
    return c.json({ error: 'Failed to delete payment', details: String(error) }, 500);
  }
});

// ============== EXPENSE ROUTES ==============

app.get("/make-server-ec69e160/expenses", requireAuth, async (c) => {
  try {
    const month = c.req.query('month');
    if (month) {
      const expenses = await db.getExpensesForMonth(month);
      return c.json({ expenses });
    } else {
      const expenses = await db.getAllExpenses();
      return c.json({ expenses });
    }
  } catch (error) {
    console.log('Error fetching expenses:', error);
    return c.json({ error: 'Failed to fetch expenses', details: String(error) }, 500);
  }
});

app.post("/make-server-ec69e160/expenses", requireAuth, async (c) => {
  try {
    const expense: Expense = await c.req.json();
    await db.createExpense(expense);
    return c.json({ success: true, expense });
  } catch (error) {
    console.log('Error creating expense:', error);
    return c.json({ error: 'Failed to create expense', details: String(error) }, 500);
  }
});

app.put("/make-server-ec69e160/expenses/:id", requireAuth, async (c) => {
  try {
    const expense: Expense = await c.req.json();
    await db.updateExpense(expense);
    return c.json({ success: true, expense });
  } catch (error) {
    console.log('Error updating expense:', error);
    return c.json({ error: 'Failed to update expense', details: String(error) }, 500);
  }
});

app.delete("/make-server-ec69e160/expenses/:id", requireAuth, async (c) => {
  try {
    const id = c.req.param('id');
    await db.deleteExpense(id);
    return c.json({ success: true });
  } catch (error) {
    console.log('Error deleting expense:', error);
    return c.json({ error: 'Failed to delete expense', details: String(error) }, 500);
  }
});

// ============== BATCH METER COLLECTION ==============

// Batch save meter readings (for monthly collection modal)
app.post("/make-server-ec69e160/meter-collection/batch", requireAuth, async (c) => {
  try {
    const { 
      month, 
      electricReadings, 
      waterReading, 
      monthlyRate 
    } = await c.req.json();

    if (!month) {
      return c.json({ error: 'Month is required' }, 400);
    }

    // Save electric readings
    if (electricReadings && Array.isArray(electricReadings)) {
      for (const reading of electricReadings) {
        if (reading.current_reading > 0) {
          const readingData: MonthlyElectricReading = {
            month,
            unit_id: reading.unit_id,
            previous_reading: reading.previous_reading,
            current_reading: reading.current_reading,
            used_unit: calc.calculateElectricUsedUnits(reading.previous_reading, reading.current_reading),
          };
          await db.createElectricReading(readingData);
        }
      }
    }

    // Save water reading
    if (waterReading && waterReading.current_reading > 0) {
      const waterData: WaterPumpReading = {
        month,
        previous_reading: waterReading.previous_reading,
        current_reading: waterReading.current_reading,
        total_used_unit: calc.calculateWaterUsedUnits(waterReading.previous_reading, waterReading.current_reading),
      };
      await db.createWaterReading(waterData);
    }

    // Save monthly rate
    if (monthlyRate && (monthlyRate.electric_unit_rate_bdt > 0 || monthlyRate.waste_management_rate_per_unit > 0)) {
      const rateData: MonthlyRate = {
        month,
        electric_unit_rate_bdt: monthlyRate.electric_unit_rate_bdt,
        waste_management_rate_per_unit: monthlyRate.waste_management_rate_per_unit,
      };
      await db.createMonthlyRate(rateData);
    }

    return c.json({ success: true, message: 'Meter readings saved successfully' });
  } catch (error) {
    console.log('Error saving batch meter readings:', error);
    return c.json({ error: 'Failed to save meter readings', details: String(error) }, 500);
  }
});

// ============== HISTORICAL DATA UPLOAD ==============

// Upload historical billing data
app.post("/make-server-ec69e160/historical-data/upload", requireAuth, async (c) => {
  try {
    const { records } = await c.req.json();

    if (!records || !Array.isArray(records)) {
      return c.json({ error: 'Records array is required' }, 400);
    }

    let successCount = 0;
    let errorCount = 0;
    const errors: string[] = [];

    for (const record of records) {
      try {
        const {
          month,
          unit_id,
          current_reading,
          previous_reading,
          used_unit,
          water_units,
          total_units,
          electric_bill,
          waste_bill,
          room_rent,
          previous_due,
          total_payable,
          paid_amount,
          collection_date,
        } = record;

        // Validate required fields
        if (!month || !unit_id) {
          errors.push(`Missing month or unit_id for record`);
          errorCount++;
          continue;
        }

        // Create electric reading if current_reading is provided
        if (current_reading !== undefined && current_reading > 0) {
          const electricReading: MonthlyElectricReading = {
            month,
            unit_id,
            previous_reading: previous_reading || 0,
            current_reading,
            used_unit: used_unit || (current_reading - (previous_reading || 0)),
          };
          await db.createElectricReading(electricReading);
        }

        // Create bill record
        const bill: MonthlyBill = {
          month,
          unit_id,
          rent_amount: room_rent || 0,
          electric_units: used_unit || 0,
          electric_bill: electric_bill || 0,
          water_units: water_units || 0,
          water_bill: 0, // Water bill is included in electric bill in the provided data
          waste_bill: waste_bill || 0,
          previous_due: previous_due || 0,
          total_payable: total_payable || 0,
        };
        await db.createMonthlyBill(bill);

        // Create payment record if paid_amount is provided
        if (paid_amount && paid_amount > 0) {
          const payment: Payment = {
            payment_id: `payment-${month}-${unit_id}-${Date.now()}`,
            month,
            unit_id,
            amount_paid: paid_amount,
            payment_date: collection_date || new Date().toISOString(),
            notes: 'Historical data upload',
          };
          await db.createPayment(payment);
        }

        successCount++;
      } catch (err: any) {
        errors.push(`Error processing record for ${record.unit_id}: ${err.message}`);
        errorCount++;
      }
    }

    return c.json({ 
      success: true, 
      message: `Historical data upload completed. Success: ${successCount}, Errors: ${errorCount}`,
      successCount,
      errorCount,
      errors: errors.length > 0 ? errors : undefined,
    });
  } catch (error) {
    console.log('Error uploading historical data:', error);
    return c.json({ error: 'Failed to upload historical data', details: String(error) }, 500);
  }
});

// Upload water meter historical readings
app.post("/make-server-ec69e160/historical-data/water-readings", requireAuth, async (c) => {
  try {
    const { readings } = await c.req.json();

    if (!readings || !Array.isArray(readings)) {
      return c.json({ error: 'Readings array is required' }, 400);
    }

    for (const reading of readings) {
      const { month, previous_reading, current_reading, total_used_unit } = reading;
      
      const waterReading: WaterPumpReading = {
        month,
        previous_reading,
        current_reading,
        total_used_unit: total_used_unit || (current_reading - previous_reading),
      };
      
      await db.createWaterReading(waterReading);
    }

    return c.json({ 
      success: true, 
      message: `${readings.length} water readings uploaded successfully`,
      count: readings.length,
    });
  } catch (error) {
    console.log('Error uploading water readings:', error);
    return c.json({ error: 'Failed to upload water readings', details: String(error) }, 500);
  }
});

// Upload monthly rates
app.post("/make-server-ec69e160/historical-data/monthly-rates", requireAuth, async (c) => {
  try {
    const { rates } = await c.req.json();

    if (!rates || !Array.isArray(rates)) {
      return c.json({ error: 'Rates array is required' }, 400);
    }

    for (const rate of rates) {
      const { month, electric_unit_rate_bdt, waste_management_rate_per_unit } = rate;
      
      const monthlyRate: MonthlyRate = {
        month,
        electric_unit_rate_bdt,
        waste_management_rate_per_unit,
      };
      
      await db.createMonthlyRate(monthlyRate);
    }

    return c.json({ 
      success: true, 
      message: `${rates.length} monthly rates uploaded successfully`,
      count: rates.length,
    });
  } catch (error) {
    console.log('Error uploading monthly rates:', error);
    return c.json({ error: 'Failed to upload monthly rates', details: String(error) }, 500);
  }
});

Deno.serve(app.fetch);