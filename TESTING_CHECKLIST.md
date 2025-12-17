# Testing Checklist for Rental Management App

## October 2025 Initialization Test

### 1. Database Reset & Initialize
- [ ] Click "⚠️ ডাটাবেস রিসেট করুন"
- [ ] Type "RESET" to confirm
- [ ] Click "১৮টি ইউনিট ইনিশিয়ালাইজ করুন"
- [ ] Verify success message shows:
  - 18 units created
  - 17 renters assigned
  - 17 October readings
  - 1 water meter reading
  - Collection date: 2025-11-01

### 2. Dashboard View - October 2025
- [ ] Select "অক্টোবর ২০২৫" from month dropdown
- [ ] Verify Units 1-17 show assigned rentees
- [ ] Verify Unit 18 shows as empty
- [ ] Check each unit card shows:
  - Unit number
  - Renter name and mobile
  - "এই মাসের বিল তৈরি হয়নি" message (no bills for October)

### 3. Individual Unit Details
For each Unit 1-17, click "বিস্তারিত দেখুন":

#### Unit 05 Specific Checks:
- [ ] Rentee: হাসান আলী
- [ ] Mobile: 01755555555
- [ ] Monthly Rent: ৳4500 (NOT ৳5500)
- [ ] Previous Due: ৳20940
- [ ] October Reading: 10211 units

#### Unit 13-17 Specific Checks:
- [ ] Unit 13: মনির হোসেন, Rent ৳4000, Due ৳18528
- [ ] Unit 14: জাহিদ হাসান, Rent ৳4500, Due ৳26680
- [ ] Unit 15: রাশেদ আলী, Rent ৳6000, Due ৳11022
- [ ] Unit 16: শাহীন মিয়া, Rent ৳3800, Due ৳0
- [ ] Unit 17: আলমগীর হোসেন, Rent ৳4000, Due ৳3769
- [ ] All show assigned rentees (NOT empty)

### 4. Ledger View
For any unit, open details and check ledger:
- [ ] October row shows:
  - Room Rent: Correct value from assignment
  - Electric Units: 0 (no bill generated yet)
  - Electric Bill: ৳0
  - Monthly Total: ৳0
  - Previous Due: Correct value from initialization
  - Balance: Shows previous due or 0

### 5. Rent Value Consistency
Check that monthly rent matches across:
- [ ] Dashboard card
- [ ] Unit Details page (বর্তমান ভাড়াটে তথ্য section)
- [ ] Ledger view
- [ ] Edit rentee modal

### 6. Badge Logic Test

#### Fully Paid Unit:
- [ ] Shows green border
- [ ] Shows "পরিশোধিত" badge with checkmark
- [ ] No "Due" text or badge

#### Unpaid Unit (has due):
- [ ] Shows red border  
- [ ] Shows plain text "বকেয়া আছে" (no badge box)
- [ ] No redundant badges

#### Partially Paid Unit:
- [ ] Shows yellow border
- [ ] Shows "পরিশোধিত: ৳X" in green
- [ ] Shows "বাকি: ৳Y" in red
- [ ] NO extra badge

### 7. Balance/Due Display
- [ ] No negative balances shown anywhere
- [ ] Ledger "ব্যালেন্স" column shows ৳0 or positive values only
- [ ] Due amounts match between Dashboard and Unit Details

### 8. Data Integrity Checks

#### All Units (1-18):
- [ ] Correct unit numbers
- [ ] Correct rent values match specification
- [ ] Status: Units 1-17 "Occupied", Unit 18 "Empty"

#### Electric Readings (October):
```
Unit 01: 3840
Unit 02: 10466
Unit 03: 7191
Unit 04: 4251
Unit 05: 10211
Unit 06: 9583
Unit 07: 7385
Unit 08: 10679
Unit 09: 8739
Unit 10: 9117
Unit 11: 10153
Unit 12: 6006
Unit 13: 6881
Unit 14: 9996
Unit 15: 10636
Unit 16: 20509
Unit 17: 13539
```

#### Previous Dues (October):
```
Unit 01: ৳0
Unit 02: ৳0
Unit 03: ৳0
Unit 04: ৳0
Unit 05: ৳20940
Unit 06: ৳0
Unit 07: ৳4935
Unit 08: ৳5151
Unit 09: ৳260
Unit 10: ৳6762
Unit 11: ৳0
Unit 12: ৳0
Unit 13: ৳18528
Unit 14: ৳26680
Unit 15: ৳11022
Unit 16: ৳0
Unit 17: ৳3769
```

### 9. November Bill Generation Test (Future)
When December readings are entered:
- [ ] System calculates: Nov units = Dec reading - Oct reading
- [ ] Electric bill = (electric units + water units/17) × rate
- [ ] Waste bill added
- [ ] Previous due forwarded correctly
- [ ] Total payable = rent + electric + waste + previous due

### 10. UI Consistency
- [ ] All cards same height
- [ ] Borders colored correctly
- [ ] Typography consistent
- [ ] Spacing aligned
- [ ] Badges displayed per specification
- [ ] No layout shifts or misalignments

## Known Fixed Issues
✅ MonthlyBill interface updated to use `rent_amount` (not `room_rent`)
✅ Ledger calculation fixed to use `rent_amount`
✅ Monthly total calculation: rent + electric + waste
✅ Balance calculation: max(0, totalPayable - paidAmount) - no negatives
✅ Bill generation uses `assignment.monthly_rent` correctly
✅ Dashboard fetches billing month (previous month from selected)

## Status
- [ ] All tests passed
- [ ] Issues found: _________________________
- [ ] Next steps: __________________________
