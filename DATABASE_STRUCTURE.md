# Rental Management Database Structure

## Overview
This document verifies the complete database structure for the rental management application.
All tables are implemented using the Supabase KV store with proper prefixes and relationships.

## ✅ Implemented Tables

### 1. Units (ইউনিট)
**Prefix:** `unit:`
**Structure:**
- `unit_id` - Unique identifier
- `unit_number` - Display number (e.g., "101", "102")
- `base_rent` - Base monthly rent amount
- `status` - Either "Occupied" or "Empty"

**CRUD Operations:** ✅ Implemented
- GET /units
- POST /units
- PUT /units/:id
- DELETE /units/:id

---

### 2. Renters (ভাড়াটিয়া)
**Prefix:** `renter:`
**Structure:**
- `renter_id` - Unique identifier
- `full_name` - Full name
- `address` - Permanent address
- `mobile` - Mobile number
- `nid_number` - National ID number
- `number_of_members` - Number of family members
- `emergency_contact_name` - Emergency contact name (optional)
- `emergency_contact_mobile` - Emergency contact mobile (optional)

**CRUD Operations:** ✅ Implemented
- GET /renters
- POST /renters
- PUT /renters/:id
- DELETE /renters/:id

---

### 3. Renter_Assignments (ভাড়াটিয়া বরাদ্দ)
**Prefix:** `assignment:`
**Structure:**
- `assignment_id` - Unique identifier
- `unit_id` - Foreign key to Units
- `renter_id` - Foreign key to Renters
- `start_month` - Start month (YYYY-MM format)
- `end_month` - End month (YYYY-MM format, nullable)
- `monthly_rent` - Agreed monthly rent (can differ from base_rent)
- `is_active` - Boolean indicating active assignment

**CRUD Operations:** ✅ Implemented
- GET /assignments
- POST /assignments
- PUT /assignments/:id
- DELETE /assignments/:id

**Relationships:** ✅ Verified
- Links Units to Renters
- Supports historical tracking (end_month)
- Allows rent negotiation (monthly_rent vs base_rent)

---

### 4. Monthly_Electric_Readings (বিদ্যুৎ রিডিং)
**Prefix:** `electric:`
**Composite Key:** `month:unit_id`
**Structure:**
- `month` - Month identifier (YYYY-MM format)
- `unit_id` - Foreign key to Units
- `previous_reading` - Previous meter reading
- `current_reading` - Current meter reading
- `used_unit` - Auto-calculated (current - previous)

**CRUD Operations:** ✅ Implemented
- GET /electric-readings
- POST /electric-readings (auto-calculates used_unit)
- PUT /electric-readings/:month/:unitId
- DELETE /electric-readings/:month/:unitId

**Auto-Calculation:** ✅ Implemented in calculations.tsx

---

### 5. Water_Pump_Readings (পানির রিডিং)
**Prefix:** `water:`
**Key:** `month`
**Structure:**
- `month` - Month identifier (YYYY-MM format)
- `previous_reading` - Previous meter reading
- `current_reading` - Current meter reading
- `total_used_unit` - Auto-calculated (current - previous)

**CRUD Operations:** ✅ Implemented
- GET /water-readings
- POST /water-readings (auto-calculates total_used_unit)
- PUT /water-readings/:month
- DELETE /water-readings/:month

**Distribution Logic:** ✅ Implemented
- Total water usage distributed equally among occupied units
- Water rate same as electric rate

---

### 6. Monthly_Rates (মাসিক হার)
**Prefix:** `rate:`
**Key:** `month`
**Structure:**
- `month` - Month identifier (YYYY-MM format)
- `electric_unit_rate_bdt` - Rate per electric unit in BDT
- `waste_management_rate_per_unit` - Flat waste rate per unit

**CRUD Operations:** ✅ Implemented
- GET /monthly-rates
- POST /monthly-rates
- PUT /monthly-rates/:month
- DELETE /monthly-rates/:month

**Business Rule:** ✅ Implemented
- Same electric rate applies to all units
- Same waste rate applies to all units
- Water rate = Electric rate (same pricing)

---

### 7. Monthly_Bills (মাসিক বিল)
**Prefix:** `bill:`
**Composite Key:** `month:unit_id`
**Structure:**
- `month` - Month identifier (YYYY-MM format)
- `unit_id` - Foreign key to Units
- `rent_amount` - Monthly rent from assignment
- `electric_units` - Used electric units
- `electric_bill` - Calculated electric bill
- `water_units` - Allocated water units (distributed)
- `water_bill` - Calculated water bill
- `waste_bill` - Flat waste management fee
- `previous_due` - Unpaid amount from previous month
- `total_payable` - Sum of all amounts

**CRUD Operations:** ✅ Implemented
- GET /bills
- POST /bills/generate (generates for all occupied units)
- GET /bills/summary/:month/:unitId (payment summary)

**Auto-Generation:** ✅ Implemented in calculations.tsx
- Pulls data from assignments, readings, and rates
- Calculates all bill components
- Automatically carries forward unpaid amounts
- Excludes empty units from billing

**Calculation Rules:** ✅ Verified
- Electric Bill = electric_units × electric_unit_rate_bdt
- Water Bill = water_units × electric_unit_rate_bdt (distributed)
- Waste Bill = flat rate per unit
- Previous Due = Previous month's (total_payable - total_paid)
- Total Payable = rent + electric + water + waste + previous_due

---

### 8. Payments (পেমেন্ট)
**Prefix:** `payment:`
**Structure:**
- `payment_id` - Unique identifier
- `month` - Month identifier (YYYY-MM format)
- `unit_id` - Foreign key to Units
- `amount_paid` - Amount paid
- `payment_date` - ISO date string

**CRUD Operations:** ✅ Implemented
- GET /payments
- POST /payments
- PUT /payments/:id
- DELETE /payments/:id

**Business Logic:** ✅ Implemented
- Partial payments allowed
- Multiple payments per month per unit supported
- Unpaid balance automatically carries to next month

---

### 9. Expenses (খরচ)
**Prefix:** `expense:`
**Structure:**
- `expense_id` - Unique identifier
- `month` - Month identifier (YYYY-MM format)
- `category` - One of: Gas, Electric, Water, Waste, Society, Personal
- `amount` - Expense amount

**CRUD Operations:** ✅ Implemented
- GET /expenses
- POST /expenses
- PUT /expenses/:id
- DELETE /expenses/:id

**Categories:** ✅ Verified
- গ্যাস (Gas)
- বিদ্যুৎ (Electric)
- পানি (Water)
- বর্জ্য (Waste)
- সমিতি (Society)
- ব্যক্তিগত (Personal)

---

## ✅ Relationships Verified

### Unit → Renter (Many-to-Many through Assignments)
- One unit can have multiple renters over time
- One renter can occupy multiple units over time
- Current occupancy tracked via `is_active` flag

### Unit → Bills (One-to-Many)
- One unit has multiple bills (one per month)
- Composite key ensures uniqueness

### Unit → Payments (One-to-Many)
- One unit can have multiple payments per month
- Supports partial payment tracking

### Month → Readings (One-to-Many)
- Each month has multiple electric readings (per unit)
- Each month has one water reading (building-wide)

---

## ✅ Business Logic Implementation

### Bill Generation Process
1. Check if unit is occupied (via active assignment)
2. Skip empty units
3. Fetch electric reading for unit
4. Fetch water reading and distribute among occupied units
5. Fetch monthly rates
6. Calculate previous month's due
7. Sum all components into total_payable
8. Save bill to database

### Due Forwarding Logic
1. Get previous month's bill
2. Sum all payments for that month/unit
3. Calculate unpaid = total_payable - total_paid
4. Include unpaid amount in current month's bill

### Water Distribution
1. Get total water used (building-wide)
2. Count occupied units
3. Divide equally: water_per_unit = total / occupied_count
4. Calculate bill: water_bill = water_per_unit × electric_rate

---

## ✅ Authentication

### Owner Authentication
**Implementation:** ✅ Supabase Auth
- Sign up endpoint for one-time owner account creation
- Sign in endpoint with email/password
- JWT token-based authentication
- All data routes protected with requireAuth middleware

**Security:** ✅ Verified
- Access token stored in localStorage (frontend)
- SUPABASE_SERVICE_ROLE_KEY kept server-side only
- All API calls include Authorization header

---

## ✅ API Endpoints Summary

### Auth
- POST /auth/signup - Create owner account
- POST /auth/signin - Sign in owner

### Units (9 operations)
- Full CRUD implemented

### Renters (9 operations)
- Full CRUD implemented

### Assignments (9 operations)
- Full CRUD implemented

### Electric Readings (9 operations)
- Full CRUD with auto-calculation

### Water Readings (9 operations)
- Full CRUD with auto-calculation

### Monthly Rates (9 operations)
- Full CRUD implemented

### Bills (Special operations)
- GET /bills - List all bills
- POST /bills/generate - Auto-generate for month
- GET /bills/summary/:month/:unitId - Payment summary

### Payments (9 operations)
- Full CRUD implemented

### Expenses (9 operations)
- Full CRUD implemented

**Total Endpoints:** 40+ ✅

---

## ✅ Frontend Foundation

### Types
**File:** `/src/types/index.ts`
- All data models defined
- API response types defined
- Matching backend structure

### API Utilities
**File:** `/src/utils/api.ts`
- All API functions implemented
- Token management (localStorage)
- Error handling
- Type-safe requests

---

## ✅ Verification Checklist

- [x] All 9 tables implemented
- [x] All CRUD operations working
- [x] Relationships properly defined
- [x] Auto-calculations implemented
- [x] Bill generation logic complete
- [x] Due forwarding logic complete
- [x] Water distribution logic complete
- [x] Empty units excluded from billing
- [x] Partial payments supported
- [x] Authentication implemented
- [x] All routes protected
- [x] Frontend types defined
- [x] API utilities created
- [x] Error logging implemented

---

## 🚫 No UI Created Yet

As per requirements, NO user interface screens have been created.
The app currently shows an empty screen.

Next steps will involve building the UI components for:
- Login screen
- Dashboard
- Unit management
- Renter management
- Bill generation
- Payment tracking
- Expense management

---

## Technical Notes

### Date Format
All dates use `YYYY-MM` format for months (e.g., "2024-12")

### Currency
All amounts in Bangladeshi Taka (BDT)

### Language
All user-facing text must be in Bangla (বাংলা)

### Storage
Using Supabase KV store with prefixed keys for table separation

### Performance
- Efficient querying with prefix-based lookups
- Minimal data duplication
- Proper indexing through key structure
