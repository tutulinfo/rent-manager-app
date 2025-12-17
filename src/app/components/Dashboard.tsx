import { useState, useEffect } from 'react';
import { 
  Plus, 
  Edit, 
  Trash2, 
  User, 
  AlertCircle,
  CheckCircle,
  Home as HomeIcon,
  Zap,
  Droplet,
  Trash,
  Calendar,
  Eye,
  DollarSign,
  ChevronDown,
  ChevronUp,
  Settings
} from 'lucide-react';
import { projectId, publicAnonKey } from '../../../utils/supabase/info';
import { UnitManagementModal } from './UnitManagementModal';
import { fetchWithAuth } from '../utils/auth';

interface Unit {
  unit_id: string;
  unit_number: string;
  base_rent: number;
  status: string;
}

interface Renter {
  renter_id: string;
  full_name: string;
  address: string;
  mobile: string;
  nid_number?: string;
  number_of_members?: number;
  emergency_contact_name?: string;
  emergency_contact_mobile?: string;
}

interface RenterAssignment {
  assignment_id: string;
  unit_id: string;
  renter_id: string;
  monthly_rent: number;
  move_in_date: string;
  move_out_date?: string;
  is_active: boolean;
}

interface MonthlyBill {
  month: string;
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

interface PaymentSummary {
  totalPayable: number;
  totalPaid: number;
  remaining: number;
}

interface UnitCardData {
  unit: Unit;
  renter: Renter | null;
  assignment: RenterAssignment | null;
  bill: MonthlyBill | null;
  paymentSummary: PaymentSummary | null;
}

interface DashboardProps {
  onOpenMeterCollection: () => void;
  onOpenAddPayment: () => void;
}

export function Dashboard({ onOpenMeterCollection, onOpenAddPayment }: DashboardProps) {
  const [selectedMonth, setSelectedMonth] = useState<string>('');
  const [unitsData, setUnitsData] = useState<UnitCardData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Month selector dropdown state
  const [availableMonths, setAvailableMonths] = useState<string[]>([]);
  const [showMonthDropdown, setShowMonthDropdown] = useState(false);
  
  // Show unit management section (collapsed by default)
  const [showUnitMgmtSection, setShowUnitMgmtSection] = useState(false);

  // Unit management modals
  const [showAddUnit, setShowAddUnit] = useState(false);
  const [showRenameUnit, setShowRenameUnit] = useState(false);
  const [showEditRenter, setShowEditRenter] = useState(false);
  const [selectedUnit, setSelectedUnit] = useState<Unit | null>(null);
  const [selectedRenter, setSelectedRenter] = useState<Renter | null>(null);
  
  // Unit Management Modal
  const [showUnitManagement, setShowUnitManagement] = useState(false);
  const [managementUnitId, setManagementUnitId] = useState('');
  const [managementUnitNumber, setManagementUnitNumber] = useState('');

  // Form states
  const [newUnitNumber, setNewUnitNumber] = useState('');
  const [newBaseRent, setNewBaseRent] = useState('');
  const [renameUnitNumber, setRenameUnitNumber] = useState('');

  // Initialize with current month
  useEffect(() => {
    const now = new Date();
    const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    setSelectedMonth(currentMonth);
    
    // Debug: Check server environment
    checkServerEnvironment();
    
    // Fetch available months
    fetchAvailableMonths();
  }, []);

  const checkServerEnvironment = async () => {
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-ec69e160/debug/env`
      );
      const data = await response.json();
      console.log('Server environment check:', data);
    } catch (err) {
      console.error('Failed to check server environment:', err);
    }
  };

  // Fetch available months from server
  const fetchAvailableMonths = async () => {
    try {
      const response = await fetchWithAuth(
        `https://${projectId}.supabase.co/functions/v1/make-server-ec69e160/available-months`
      );
      
      if (response.ok) {
        const data = await response.json();
        const months = data.months || [];
        setAvailableMonths(months);
        
        // If no months available, set current month as default
        if (months.length === 0) {
          const now = new Date();
          const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
          setAvailableMonths([currentMonth]);
        }
      }
    } catch (err) {
      console.error('Failed to fetch available months:', err);
    }
  };

  // Fetch data when month changes
  useEffect(() => {
    if (selectedMonth) {
      fetchDashboardData();
    }
  }, [selectedMonth]);

  // Helper function to get month display name in Bangla
  const getBanglaMonthYear = (monthStr: string): string => {
    const monthNames = ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'];
    const [year, month] = monthStr.split('-');
    const monthIndex = parseInt(month) - 1;
    return `${monthNames[monthIndex]} ${year}`;
  };

  const fetchDashboardData = async () => {
    setLoading(true);
    setError('');
    
    try {
      console.log('Fetching dashboard data...');
      
      // Calculate billing month (previous month from selected)
      const [year, month] = selectedMonth.split('-').map(Number);
      let billingMonth = month - 1;
      let billingYear = year;
      if (billingMonth === 0) {
        billingMonth = 12;
        billingYear -= 1;
      }
      const billingMonthStr = `${billingYear}-${String(billingMonth).padStart(2, '0')}`;

      console.log('Billing month:', billingMonthStr);

      // Fetch all required data using fetchWithAuth
      const [unitsRes, assignmentsRes, rentersRes, billsRes] = await Promise.all([
        fetchWithAuth(`https://${projectId}.supabase.co/functions/v1/make-server-ec69e160/units`),
        fetchWithAuth(`https://${projectId}.supabase.co/functions/v1/make-server-ec69e160/assignments`),
        fetchWithAuth(`https://${projectId}.supabase.co/functions/v1/make-server-ec69e160/renters`),
        fetchWithAuth(`https://${projectId}.supabase.co/functions/v1/make-server-ec69e160/bills?month=${billingMonthStr}`),
      ]);

      console.log('All fetch requests completed');

      // Check each response individually for better error messages
      if (!unitsRes.ok) {
        const errorData = await unitsRes.json().catch(() => ({ error: unitsRes.statusText }));
        console.error('Units fetch error:', errorData);
        throw new Error(`ইউনিট ডেটা লোড করতে ব্যর্থ: ${errorData.message || errorData.error || unitsRes.statusText}`);
      }

      if (!assignmentsRes.ok) {
        const errorData = await assignmentsRes.json().catch(() => ({ error: assignmentsRes.statusText }));
        console.error('Assignments fetch error:', errorData);
        throw new Error(`অ্যাসাইনমেন্ট ডেটা লোড করতে ব্যর্থ: ${errorData.message || errorData.error || assignmentsRes.statusText}`);
      }

      if (!rentersRes.ok) {
        const errorData = await rentersRes.json().catch(() => ({ error: rentersRes.statusText }));
        console.error('Renters fetch error:', errorData);
        throw new Error(`ভাড়াটিয়া ডেটা লোড করতে ব্যর্থ: ${errorData.message || errorData.error || rentersRes.statusText}`);
      }

      if (!billsRes.ok) {
        const errorData = await billsRes.json().catch(() => ({ error: billsRes.statusText }));
        console.error('Bills fetch error:', errorData);
        throw new Error(`বিল ডেটা লোড করতে ব্যর্থ: ${errorData.message || errorData.error || billsRes.statusText}`);
      }

      const unitsData = await unitsRes.json();
      const assignmentsData = await assignmentsRes.json();
      const rentersData = await rentersRes.json();
      const billsData = await billsRes.json();

      const units: Unit[] = unitsData.units || [];
      const assignments: RenterAssignment[] = assignmentsData.assignments || [];
      const renters: Renter[] = rentersData.renters || [];
      const bills: MonthlyBill[] = billsData.bills || [];

      // Build unit card data
      const cardsData: UnitCardData[] = [];
      
      for (const unit of units) {
        // Find active assignment for this unit
        const assignment = assignments.find(a => a.unit_id === unit.unit_id && a.is_active);
        
        // Find renter if assigned
        const renter = assignment ? renters.find(r => r.renter_id === assignment.renter_id) : null;
        
        // Find bill for this unit and month
        const bill = bills.find(b => b.unit_id === unit.unit_id);
        
        // Fetch payment summary if bill exists
        let paymentSummary: PaymentSummary | null = null;
        if (bill) {
          try {
            const summaryRes = await fetchWithAuth(
              `https://${projectId}.supabase.co/functions/v1/make-server-ec69e160/bills/summary/${selectedMonth}/${unit.unit_id}`
            );
            if (summaryRes.ok) {
              const summaryData = await summaryRes.json();
              paymentSummary = summaryData.summary || null;
            }
          } catch (err) {
            console.error('Error fetching payment summary:', err);
          }
        }

        cardsData.push({
          unit,
          renter: renter || null,
          assignment: assignment || null,
          bill,
          paymentSummary,
        });
      }

      // Sort by unit number
      cardsData.sort((a, b) => {
        const numA = parseInt(a.unit.unit_number);
        const numB = parseInt(b.unit.unit_number);
        return numA - numB;
      });

      setUnitsData(cardsData);
    } catch (err: any) {
      console.error('Error fetching dashboard data:', err);
      setError(err.message || 'ডেটা লোড করতে সমস্যা হয়েছে');
    } finally {
      setLoading(false);
    }
  };

  // Handle add new unit
  const handleAddUnit = async () => {
    if (!newUnitNumber.trim()) {
      alert('ইউনিট নম্বর প্রদান করুন');
      return;
    }

    try {
      const token = localStorage.getItem('access_token');
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-ec69e160/units`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            unit_id: `unit-${Date.now()}`,
            unit_number: newUnitNumber,
            base_rent: parseInt(newBaseRent) || 0,
            status: 'Empty',
          }),
        }
      );

      if (!response.ok) {
        throw new Error('ইউনিট তৈরি করতে ব্যর্থ');
      }

      setShowAddUnit(false);
      setNewUnitNumber('');
      setNewBaseRent('');
      fetchDashboardData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Handle rename unit
  const handleRenameUnit = async () => {
    if (!selectedUnit || !renameUnitNumber.trim()) {
      return;
    }

    try {
      const token = localStorage.getItem('access_token');
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-ec69e160/units/${selectedUnit.unit_id}`,
        {
          method: 'PUT',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            ...selectedUnit,
            unit_number: renameUnitNumber,
          }),
        }
      );

      if (!response.ok) {
        throw new Error('ইউনিট অপডেট করতে ব্যর্থ');
      }

      setShowRenameUnit(false);
      setSelectedUnit(null);
      setRenameUnitNumber('');
      fetchDashboardData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Handle delete unit
  const handleDeleteUnit = async (unit: Unit) => {
    if (!confirm(`আপনি কি নিশ্চিত যে ইউনিট ${unit.unit_number} মুছে ফেলতে চান?`)) {
      return;
    }

    try {
      const token = localStorage.getItem('access_token');
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-ec69e160/units/${unit.unit_id}`,
        {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error('ইউনিট মুছতে ব্যর্থ');
      }

      fetchDashboardData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Handle edit renter
  const handleEditRenter = async (renter: Renter) => {
    setSelectedRenter(renter);
    setShowEditRenter(true);
  };

  // Initialize database with 17 units
  const handleInitializeDatabase = async () => {
    if (!confirm('আপনি কি নিশ্চিত যে অক্টোবর ২০২৫ ডেটাসেট দিয়ে ডাটাবেস ইনিশিয়ালাইজ করতে চান?\n\n১৮টি ইউনিট তৈরি হবে (১৭টি ভাড়াটিয়া সহ, ১টি খালি)')) {
      return;
    }

    try {
      setLoading(true);
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-ec69e160/initialize`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${publicAnonKey}`,
            'Content-Type': 'application/json',
          },
        }
      );

      const responseData = await response.json();
      console.log('Initialize response:', responseData);

      if (!response.ok) {
        throw new Error(responseData.error || responseData.details || 'ডাটাবেস ইনিশিয়ালাইজ করতে ব্যর্থ');
      }

      alert(`✅ সফলভাবে অক্টোবর ২০২৫ ডেটা দিয়ে ইনিশিয়ালাইজ হয়েছে!\n\n${responseData.message}\n\n📊 ১৮টি ইউনিট\n👥 ১৭টি ভাড়াটিয়া\n⚡ ১৭টি অক্টোবর রিডিং\n💧 ১টি পানি মিটার রিডিং\n📅 সংগ্রহের তারিখ: ${responseData.details?.collectionDate || '২০২৫-১১-০১'}`);
      await fetchDashboardData();
    } catch (err: any) {
      console.error('Initialize error:', err);
      alert(err.message || 'ডাটাবেস ইনিশিয়ালাইজ করতে ব্যর্থ');
    } finally {
      setLoading(false);
    }
  };

  // Reset database - Delete all data
  const handleResetDatabase = async () => {
    const confirmation = confirm(
      '⚠️ সতর্কতা: এটি সমস্ত ডেটা মুছে ফেলবে!\n\nআপনি কি নিশ্চিত যে আপনি সম্পূর্ণ ডাটাবেস রিসেট করতে চান?'
    );
    
    if (!confirmation) {
      return;
    }

    // Second confirmation
    const doubleCheck = prompt(
      'নিশ্চিত করতে "RESET" টাইপ করুন:'
    );

    if (doubleCheck !== 'RESET') {
      alert('রিসেট বাতিল করা হয়েছে');
      return;
    }

    try {
      setLoading(true);
      const token = localStorage.getItem('access_token');
      const response = await fetchWithAuth(
        `https://${projectId}.supabase.co/functions/v1/make-server-ec69e160/reset`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token || publicAnonKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ keepReadings: false }),
        }
      );

      const responseData = await response.json();
      console.log('Reset response:', responseData);

      if (!response.ok) {
        throw new Error(responseData.error || responseData.details || 'ডাটাবেস রিসেট করতে ব্যর্থ');
      }

      alert(`✅ ডাটাবেস রিসেট সম্পন্ন হয়েছে!\n\n${responseData.deletedCount} টি রেকর্ড মুছে ফেলা হয়েছে।`);
      await fetchDashboardData();
    } catch (err: any) {
      console.error('Reset error:', err);
      alert(err.message || 'ডাটাবেস রিসেট করতে ব্যর্থ');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-4 md:p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl md:text-3xl font-bold text-gray-800 mb-2">
          ড্যাশবোর্ড
        </h1>
        <p className="text-gray-600">ভাড়া ব্যবস্থাপনা সিস্টেম</p>
      </div>

      {/* Month Selector & Actions */}
      <div className="bg-white rounded-lg shadow p-4 md:p-6 mb-6">
        <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
          {/* Month Selector - Dropdown */}
          <div className="flex items-center gap-3 w-full md:w-auto">
            <Calendar className="w-5 h-5 text-blue-600" />
            <div className="flex-1 md:flex-initial">
              <label className="block text-sm text-gray-600 mb-1">মাস নির্বাচন করুন</label>
              
              {/* Desktop - Dropdown Button */}
              <div className="relative hidden md:block">
                <button
                  onClick={() => setShowMonthDropdown(!showMonthDropdown)}
                  className="px-4 py-2 pr-10 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 flex items-center gap-2 bg-white min-w-[200px] text-left hover:bg-gray-50 transition-colors"
                >
                  <span className="flex-1">{selectedMonth ? getBanglaMonthYear(selectedMonth) : 'মাস নির্বাচন করুন'}</span>
                  <ChevronDown className={`w-4 h-4 text-gray-600 absolute right-3 top-1/2 -translate-y-1/2 transition-transform ${showMonthDropdown ? 'rotate-180' : ''}`} />
                </button>
                
                {/* Dropdown Menu */}
                {showMonthDropdown && (
                  <>
                    {/* Backdrop */}
                    <div 
                      className="fixed inset-0 z-10" 
                      onClick={() => setShowMonthDropdown(false)}
                    />
                    
                    {/* Dropdown List */}
                    <div className="absolute top-full left-0 mt-1 bg-white border border-gray-300 rounded-lg shadow-lg z-20 min-w-[200px] max-h-64 overflow-y-auto">
                      {availableMonths.length > 0 ? (
                        availableMonths.map((month) => (
                          <button
                            key={month}
                            onClick={() => {
                              setSelectedMonth(month);
                              setShowMonthDropdown(false);
                            }}
                            className={`w-full px-4 py-2 text-left hover:bg-blue-50 transition-colors ${
                              selectedMonth === month ? 'bg-blue-100 font-medium' : ''
                            }`}
                          >
                            {getBanglaMonthYear(month)}
                          </button>
                        ))
                      ) : (
                        <div className="px-4 py-3 text-gray-500 text-sm text-center">
                          কোনো ডেটা পাওয়া যায়নি
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>

              {/* Mobile - Full Screen Modal */}
              <button
                onClick={() => setShowMonthDropdown(true)}
                className="md:hidden px-4 py-2 pr-10 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 flex items-center gap-2 bg-white w-full text-left hover:bg-gray-50 transition-colors relative"
              >
                <span className="flex-1">{selectedMonth ? getBanglaMonthYear(selectedMonth) : 'মাস নির্বাচন করুন'}</span>
                <ChevronDown className="w-4 h-4 text-gray-600 absolute right-3 top-1/2 -translate-y-1/2" />
              </button>

              {/* Mobile Full Screen Dropdown */}
              {showMonthDropdown && (
                <div className="md:hidden fixed inset-0 bg-black bg-opacity-50 z-50 flex flex-col">
                  {/* Header */}
                  <div className="bg-white p-4 flex items-center justify-between border-b">
                    <h3 className="font-semibold text-gray-800">মাস নির্বাচন করুন</h3>
                    <button
                      onClick={() => setShowMonthDropdown(false)}
                      className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                    >
                      <span className="text-2xl text-gray-600">&times;</span>
                    </button>
                  </div>
                  
                  {/* Month List */}
                  <div className="flex-1 bg-white overflow-y-auto">
                    {availableMonths.length > 0 ? (
                      availableMonths.map((month) => (
                        <button
                          key={month}
                          onClick={() => {
                            setSelectedMonth(month);
                            setShowMonthDropdown(false);
                          }}
                          className={`w-full px-6 py-4 text-left border-b border-gray-100 hover:bg-blue-50 transition-colors ${
                            selectedMonth === month ? 'bg-blue-100 font-medium' : ''
                          }`}
                        >
                          {getBanglaMonthYear(month)}
                        </button>
                      ))
                    ) : (
                      <div className="p-8 text-gray-500 text-center">
                        কোনো ডেটা পাওয়া যায়নি
                      </div>
                    )}
                  </div>
                  
                  {/* Bottom Button */}
                  <div className="bg-white p-4 border-t">
                    <button
                      onClick={() => setShowMonthDropdown(false)}
                      className="w-full px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
                    >
                      সম্পন্ন
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Primary Actions */}
          <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
            <button
              onClick={onOpenMeterCollection}
              className="px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center justify-center gap-2"
            >
              <Zap className="w-5 h-5" />
              মিটার রিডিং সংগ্রহ করুন
            </button>
            <button
              onClick={onOpenAddPayment}
              className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center justify-center gap-2"
            >
              <CheckCircle className="w-5 h-5" />
              পেমেন্ট যোগ করুন
            </button>
          </div>
        </div>
      </div>

      {/* Unit Management Actions - Collapsible */}
      <div className="bg-gray-50 rounded-lg shadow-sm border border-gray-200 mb-6">
        <button
          onClick={() => setShowUnitMgmtSection(!showUnitMgmtSection)}
          className="w-full flex items-center justify-between p-4 hover:bg-gray-100 transition-colors rounded-lg"
        >
          <div className="flex items-center gap-2">
            <Settings className="w-5 h-5 text-gray-600" />
            <span className="text-sm text-gray-700">ইউনিট ম্যান্টেনেন্স (যোগ/সম্পাদনা/মুছুন)</span>
          </div>
          {showUnitMgmtSection ? (
            <ChevronUp className="w-5 h-5 text-gray-600" />
          ) : (
            <ChevronDown className="w-5 h-5 text-gray-600" />
          )}
        </button>
        
        {showUnitMgmtSection && (
          <div className="p-4 border-t border-gray-200 bg-white rounded-b-lg">
            <div className="space-y-3">
              <button
                onClick={() => setShowAddUnit(true)}
                className="w-full px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors flex items-center justify-center gap-2"
              >
                <Plus className="w-4 h-4" />
                নতুন ইউনিট যোগ করুন
              </button>
              
              {unitsData.length > 0 && (
                <div className="mt-4">
                  <p className="text-sm text-gray-600 mb-2">সকল ইউনিট:</p>
                  <div className="max-h-60 overflow-y-auto space-y-2">
                    {unitsData.map((data) => (
                      <div
                        key={data.unit.unit_id}
                        className="flex items-center justify-between p-2 bg-gray-50 rounded border border-gray-200 hover:border-gray-300 transition-colors"
                      >
                        <span className="text-sm text-gray-700">
                          ইউনিট {data.unit.unit_number} ({data.unit.status === 'Occupied' ? 'ভাড়াটে আছে' : 'ালি'})
                        </span>
                        <div className="flex gap-1">
                          <button
                            onClick={() => {
                              setSelectedUnit(data.unit);
                              setRenameUnitNumber(data.unit.unit_number);
                              setShowRenameUnit(true);
                            }}
                            className="p-1.5 hover:bg-blue-100 rounded transition-colors"
                            title="নাম পরিবর্তন"
                          >
                            <Edit className="w-3.5 h-3.5 text-blue-600" />
                          </button>
                          <button
                            onClick={() => handleDeleteUnit(data.unit)}
                            className="p-1.5 hover:bg-red-100 rounded transition-colors"
                            title="মুছে ফেলুন"
                          >
                            <Trash2 className="w-3.5 h-3.5 text-red-600" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Error Display */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="text-red-700">{error}</p>
            {error.includes('Invalid JWT') || error.includes('401') || error.includes('Unauthorized') ? (
              <button
                onClick={() => {
                  localStorage.removeItem('access_token');
                  localStorage.removeItem('refresh_token');
                  window.location.reload();
                }}
                className="mt-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
              >
                লগ আউট করুন এবং পুনরায় লগইন করুন
              </button>
            ) : null}
          </div>
        </div>
      )}

      {/* Loading State */}
      {loading && (
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          <p className="mt-4 text-gray-600">ডেটা লোড হচ্ছে...</p>
        </div>
      )}

      {/* Units Grid */}
      {!loading && unitsData.length === 0 && (
        <div className="text-center py-12 bg-white rounded-lg shadow">
          <HomeIcon className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-600 mb-4">কোনো ইউনিট পাওয়া যায়নি</p>
          <p className="text-sm text-gray-500 mb-6">
            প্রথমবার ব্যবহার করছেন? ১৭টি ইউনিট দিয়ে ডাটাবেস ইনিশিয়ালাইজ করুন অথবা ম্যানুয়ালি ইউনিট যোগ করুন
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <button
              onClick={handleInitializeDatabase}
              className="px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
            >
              ১৮টি ইউনিট ইনিশিয়ালাইজ করুন
            </button>
            <button
              onClick={() => setShowAddUnit(true)}
              className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              প্রথম ইউনিট যোগ করুন
            </button>
            <button
              onClick={handleResetDatabase}
              className="px-6 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
            >
              ⚠️ ডাটাবেস রিসেট করুন
            </button>
          </div>
        </div>
      )}

      {!loading && unitsData.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {unitsData.map((data) => (
            <UnitCard
              key={data.unit.unit_id}
              data={data}
              onEditRenter={handleEditRenter}
              onViewDetails={(unitId, unitNumber) => {
                setManagementUnitId(unitId);
                setManagementUnitNumber(unitNumber);
                setShowUnitManagement(true);
              }}
            />
          ))}
        </div>
      )}

      {/* Add Unit Modal */}
      {showAddUnit && (
        <Modal
          title="নতুন ইউনিট যোগ করুন"
          onClose={() => {
            setShowAddUnit(false);
            setNewUnitNumber('');
            setNewBaseRent('');
          }}
        >
          <div className="space-y-4">
            <div>
              <label className="block text-gray-700 mb-2">
                ইউনিট নম্বর <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={newUnitNumber}
                onChange={(e) => setNewUnitNumber(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="উদাহরণ: 18"
              />
            </div>
            <div>
              <label className="block text-gray-700 mb-2">বেস ভাড়া (ঐচ্ছিক)</label>
              <input
                type="number"
                value={newBaseRent}
                onChange={(e) => setNewBaseRent(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="উদাহরণ: 5000"
              />
            </div>
            <div className="flex gap-3 justify-end pt-4">
              <button
                onClick={() => {
                  setShowAddUnit(false);
                  setNewUnitNumber('');
                  setNewBaseRent('');
                }}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                বাতিল
              </button>
              <button
                onClick={handleAddUnit}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                যোগ করুন
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Rename Unit Modal */}
      {showRenameUnit && selectedUnit && (
        <Modal
          title="ইউনিট নাম পরিবর্তন করুন"
          onClose={() => {
            setShowRenameUnit(false);
            setSelectedUnit(null);
            setRenameUnitNumber('');
          }}
        >
          <div className="space-y-4">
            <div>
              <label className="block text-gray-700 mb-2">
                নতুন ইউনিট নম্বর <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={renameUnitNumber}
                onChange={(e) => setRenameUnitNumber(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="নতুন নম্বর লিখুন"
              />
            </div>
            <div className="flex gap-3 justify-end pt-4">
              <button
                onClick={() => {
                  setShowRenameUnit(false);
                  setSelectedUnit(null);
                  setRenameUnitNumber('');
                }}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                বাতিল
              </button>
              <button
                onClick={handleRenameUnit}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                সংরক্ষণ করুন
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Edit Renter Modal */}
      {showEditRenter && selectedRenter && (
        <EditRenterModal
          renter={selectedRenter}
          onClose={() => {
            setShowEditRenter(false);
            setSelectedRenter(null);
          }}
          onSave={() => {
            setShowEditRenter(false);
            setSelectedRenter(null);
            fetchDashboardData();
          }}
        />
      )}

      {/* Unit Management Modal */}
      {showUnitManagement && (
        <UnitManagementModal
          isOpen={showUnitManagement}
          unitId={managementUnitId}
          unitNumber={managementUnitNumber}
          onClose={() => {
            setShowUnitManagement(false);
            setManagementUnitId('');
            setManagementUnitNumber('');
            fetchDashboardData(); // Refresh data when closing
          }}
        />
      )}
    </div>
  );
}

// Unit Card Component
interface UnitCardProps {
  data: UnitCardData;
  onEditRenter: (renter: Renter) => void;
  onViewDetails?: (unitId: string, unitNumber: string) => void;
}

function UnitCard({ data, onEditRenter, onViewDetails }: UnitCardProps) {
  const { unit, renter, bill, paymentSummary } = data;
  const isEmpty = !renter;
  const isPaid = paymentSummary && paymentSummary.remaining === 0;
  const isPartiallyPaid = paymentSummary && paymentSummary.totalPaid > 0 && paymentSummary.remaining > 0;
  const isUnpaid = paymentSummary && paymentSummary.totalPaid === 0 && paymentSummary.remaining > 0;

  // Determine border color based on payment status
  let borderColor = 'border-gray-200'; // Empty/No bill
  if (bill && paymentSummary) {
    if (isPaid) {
      borderColor = 'border-green-400';
    } else if (isUnpaid) {
      borderColor = 'border-red-400';
    } else if (isPartiallyPaid) {
      borderColor = 'border-yellow-400';
    }
  }

  // Calculate electric rate
  const electricRate = bill && bill.electric_units > 0 
    ? (bill.electric_bill / bill.electric_units).toFixed(2)
    : 0;

  return (
    <div className={`bg-white rounded-lg shadow border-2 ${borderColor} p-4 hover:shadow-md transition-shadow flex flex-col h-[420px]`}>
      {/* Header - Unit Name/Number + View Details Icon */}
      <div className="flex items-start justify-between mb-3">
        <h3 className="text-xl font-bold text-gray-800">
          ইউনিট {unit.unit_number}
        </h3>
        
        {/* View Details Icon Button (top right) */}
        {!isEmpty && (
          <button
            onClick={() => onViewDetails?.(unit.unit_id, unit.unit_number)}
            className="p-2 hover:bg-blue-50 rounded-full transition-colors group"
            title="বিস্তারিত দেখুন"
          >
            <Eye className="w-5 h-5 text-blue-600 group-hover:text-blue-700" />
          </button>
        )}
      </div>

      {/* Rentee Info */}
      {renter && (
        <div className="mb-4 pb-3 border-b border-gray-200">
          <p className="text-sm font-medium text-gray-800">{renter.full_name}</p>
          <p className="text-sm text-gray-600">মোবাইল: {renter.mobile}</p>
        </div>
      )}

      {/* Billing Section */}
      {bill && (
        <div className="space-y-2 text-sm flex-1">
          {/* Room Rent */}
          <div className="flex items-start justify-between">
            <span className="text-gray-700">রুম ভাড়া</span>
            <span className="font-medium text-right">৳{Math.round(bill.rent_amount)}</span>
          </div>

          {/* Electricity Bill with calculation */}
          <div className="flex items-start justify-between">
            <span className="text-gray-700">বিদ্যুৎ বিল</span>
            <div className="text-right">
              <div className="text-xs text-gray-500">
                {Math.round(bill.electric_units)} × ৳{electricRate}
              </div>
              <div className="font-medium">৳{Math.round(bill.electric_bill)}</div>
            </div>
          </div>

          {/* Waste Bill */}
          <div className="flex items-start justify-between">
            <span className="text-gray-700">বর্জ্য বিল</span>
            <span className="font-medium text-right">৳{Math.round(bill.waste_bill)}</span>
          </div>

          {/* Divider */}
          <div className="border-t border-gray-300 my-2"></div>

          {/* Monthly Summary */}
          <div className="space-y-1.5">
            {/* Monthly Bill Total */}
            <div className="flex items-center justify-between font-semibold text-gray-800">
              <span>মাসিক মোট বিল</span>
              <span>৳{Math.round(bill.rent_amount + bill.electric_bill + bill.waste_bill)}</span>
            </div>

            {/* Previous Due (only if exists) */}
            {bill.previous_due > 0 && (
              <div className="flex items-center justify-between text-orange-600">
                <span>পূর্ববর্তী বকেয়া (+)</span>
                <span className="font-medium">৳{Math.round(bill.previous_due)}</span>
              </div>
            )}

            {/* Divider */}
            <div className="border-t-2 border-gray-400 my-2"></div>

            {/* Total Payable */}
            <div className="flex items-center justify-between font-bold text-gray-900">
              <span>মোট পরিশোধযোগ্য</span>
              <span className="text-lg">৳{Math.round(bill.total_payable)}</span>
            </div>
          </div>

          {/* Payment Status */}
          <div className="mt-3 pt-3 border-t border-gray-200">
            {isPaid ? (
              /* Fully Paid - Show Badge */
              <div className="flex items-center justify-center gap-2 bg-green-100 text-green-700 py-2.5 px-3 rounded-lg">
                <CheckCircle className="w-5 h-5" />
                <span className="font-semibold">পরিশোধিত</span>
              </div>
            ) : isPartiallyPaid ? (
              /* Partially Paid - No Badge, Just Amounts */
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">পরিশোধিত</span>
                  <span className="font-medium text-green-600">৳{Math.round(paymentSummary.totalPaid)}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">বাকি</span>
                  <span className="font-medium text-red-600">৳{Math.round(paymentSummary.remaining)}</span>
                </div>
              </div>
            ) : isUnpaid ? (
              /* Unpaid - Plain Text, No Badge */
              <div className="text-center">
                <p className="text-red-600 font-semibold">বকেয়া আছে</p>
              </div>
            ) : null}
          </div>
        </div>
      )}

      {/* Empty Unit Message */}
      {isEmpty && (
        <div className="text-center py-6 text-gray-500 flex-1 flex flex-col items-center justify-center">
          {/* <User className="w-12 h-12 mb-2 opacity-30" /> */}
          <p className="text-sm">এই ইউনিটটি খালি</p>
        </div>
      )}

      {/* No Bill for Occupied Unit */}
      {!isEmpty && !bill && (
        <div className="text-center py-6 text-gray-500 flex-1 flex flex-col items-center justify-center">
          <AlertCircle className="w-12 h-12 mb-2 opacity-30" />
          <p className="text-sm">এই মাসের বিল তৈরি হয়নি</p>
        </div>
      )}

      {/* Add Rentee Button (only for empty units) */}
      {isEmpty && (
        <div className="mt-auto pt-3">
          <button
            onClick={() => onViewDetails?.(unit.unit_id, unit.unit_number)}
            className="w-full px-4 py-3 rounded-lg transition-colors flex items-center justify-center gap-2 font-medium shadow-sm bg-green-600 text-white hover:bg-green-700"
          >
            <Plus className="w-4 h-4" />
            <span>ভাড়াটে যোগ করুন</span>
          </button>
        </div>
      )}
    </div>
  );
}

// Modal Component
interface ModalProps {
  title: string;
  children: React.ReactNode;
  onClose: () => void;
}

function Modal({ title, children, onClose }: ModalProps) {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-gray-800">{title}</h2>
            <button
              onClick={onClose}
              className="p-1 hover:bg-gray-100 rounded transition-colors"
            >
              <span className="text-2xl text-gray-600">&times;</span>
            </button>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}

// Edit Renter Modal
interface EditRenterModalProps {
  renter: Renter;
  onClose: () => void;
  onSave: () => void;
}

function EditRenterModal({ renter, onClose, onSave }: EditRenterModalProps) {
  const [formData, setFormData] = useState({
    full_name: renter.full_name,
    address: renter.address,
    mobile: renter.mobile,
    nid_number: renter.nid_number || '',
    number_of_members: renter.number_of_members || 0,
    emergency_contact_name: renter.emergency_contact_name || '',
    emergency_contact_mobile: renter.emergency_contact_mobile || '',
  });

  const handleSubmit = async () => {
    try {
      const token = localStorage.getItem('access_token');
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-ec69e160/renters/${renter.renter_id}`,
        {
          method: 'PUT',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            ...renter,
            ...formData,
          }),
        }
      );

      if (!response.ok) {
        throw new Error('ভাড়াটিয়া পডেট করতে ব্যর্থ');
      }

      onSave();
    } catch (err: any) {
      alert(err.message);
    }
  };

  return (
    <Modal title="ভাড়াটিয়া তথ্য সম্পাদনা" onClose={onClose}>
      <div className="space-y-4">
        <div>
          <label className="block text-gray-700 mb-2">পূর্ণ নাম</label>
          <input
            type="text"
            value={formData.full_name}
            onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div>
          <label className="block text-gray-700 mb-2">ঠিকানা</label>
          <input
            type="text"
            value={formData.address}
            onChange={(e) => setFormData({ ...formData, address: e.target.value })}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div>
          <label className="block text-gray-700 mb-2">মোবাইল</label>
          <input
            type="text"
            value={formData.mobile}
            onChange={(e) => setFormData({ ...formData, mobile: e.target.value })}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div>
          <label className="block text-gray-700 mb-2">এনআইডি নম্বর</label>
          <input
            type="text"
            value={formData.nid_number}
            onChange={(e) => setFormData({ ...formData, nid_number: e.target.value })}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div>
          <label className="block text-gray-700 mb-2">সদস্য সংখ্যা</label>
          <input
            type="number"
            value={formData.number_of_members}
            onChange={(e) => setFormData({ ...formData, number_of_members: parseInt(e.target.value) || 0 })}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div>
          <label className="block text-gray-700 mb-2">জরুরী যোগাযোগের নাম</label>
          <input
            type="text"
            value={formData.emergency_contact_name}
            onChange={(e) => setFormData({ ...formData, emergency_contact_name: e.target.value })}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div>
          <label className="block text-gray-700 mb-2">জরুরী যোগাযোগ মোবাইল</label>
          <input
            type="text"
            value={formData.emergency_contact_mobile}
            onChange={(e) => setFormData({ ...formData, emergency_contact_mobile: e.target.value })}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div className="flex gap-3 justify-end pt-4">
          <button
            onClick={onClose}
            className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
          >
            বাতিল
          </button>
          <button
            onClick={handleSubmit}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            সংরক্ষণ করুন
          </button>
        </div>
      </div>
    </Modal>
  );
}