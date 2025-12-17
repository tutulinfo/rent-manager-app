import { useState, useEffect } from 'react';
import { AlertCircle, Eye, EyeOff, UserPlus, ChevronDown, ArrowLeft } from 'lucide-react';
import { projectId, publicAnonKey } from '../../../utils/supabase/info';

interface Unit {
  unit_id: string;
  unit_number: string;
  base_rent: number;
  status: 'Occupied' | 'Empty';
}

interface Renter {
  renter_id: string;
  full_name: string;
  address: string;
  mobile: string;
  nid_number: string;
  number_of_members: number;
  emergency_contact_name?: string;
  emergency_contact_mobile?: string;
}

interface Assignment {
  assignment_id: string;
  unit_id: string;
  renter_id: string;
  start_month: string;
  end_month?: string;
  monthly_rent: number;
  is_active: boolean;
}

interface Bill {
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

interface Payment {
  payment_id: string;
  month: string;
  unit_id: string;
  amount_paid: number;
  payment_date: string;
}

export function IndividualUnit() {
  const [units, setUnits] = useState<Unit[]>([]);
  const [selectedUnitId, setSelectedUnitId] = useState('');
  const [currentRenter, setCurrentRenter] = useState<Renter | null>(null);
  const [currentAssignment, setCurrentAssignment] = useState<Assignment | null>(null);
  const [showEmergency, setShowEmergency] = useState(false);
  const [bills, setBills] = useState<Bill[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [previousAssignments, setPreviousAssignments] = useState<Array<Assignment & { renter: Renter }>>([]);
  const [showAddRenterModal, setShowAddRenterModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Add navigation handler
  const handleBackToHome = () => {
    window.location.reload(); // Simple way to go back to home
  };

  // Load units on mount
  useEffect(() => {
    loadUnits();
  }, []);

  // Load unit data when selection changes
  useEffect(() => {
    if (selectedUnitId) {
      loadUnitData(selectedUnitId);
    }
  }, [selectedUnitId]);

  const loadUnits = async () => {
    try {
      const authToken = localStorage.getItem('access_token');
      const headers = {
        'Authorization': `Bearer ${authToken || publicAnonKey}`,
      };

      const res = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-ec69e160/units`,
        { headers }
      );
      const data = await res.json();
      setUnits(data.units || []);
      
      if (data.units && data.units.length > 0 && !selectedUnitId) {
        setSelectedUnitId(data.units[0].unit_id);
      }
    } catch (err) {
      setError('ইউনিট লোড করতে ব্যর্থ');
      console.error(err);
    }
  };

  const loadUnitData = async (unitId: string) => {
    setLoading(true);
    setError('');
    setShowEmergency(false);

    try {
      const authToken = localStorage.getItem('access_token');
      const headers = {
        'Authorization': `Bearer ${authToken || publicAnonKey}`,
      };

      // Load assignments
      const assignmentsRes = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-ec69e160/assignments`,
        { headers }
      );
      const assignmentsData = await assignmentsRes.json();
      const allAssignments = assignmentsData.assignments || [];

      // Find current assignment
      const currentAssign = allAssignments.find(
        (a: Assignment) => a.unit_id === unitId && a.is_active
      );
      setCurrentAssignment(currentAssign || null);

      // Find previous assignments (last 24 months)
      const now = new Date();
      const twentyFourMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 24, 1);
      const previousAssigns = allAssignments.filter(
        (a: Assignment) => a.unit_id === unitId && !a.is_active
      ).filter((a: Assignment) => {
        if (!a.end_month) return false;
        const endDate = new Date(a.end_month + '-01');
        return endDate >= twentyFourMonthsAgo;
      });

      // Load renters
      const rentersRes = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-ec69e160/renters`,
        { headers }
      );
      const rentersData = await rentersRes.json();
      const allRenters = rentersData.renters || [];

      // Set current renter
      if (currentAssign) {
        const renter = allRenters.find((r: Renter) => r.renter_id === currentAssign.renter_id);
        setCurrentRenter(renter || null);
      } else {
        setCurrentRenter(null);
      }

      // Set previous renters with details
      const previousWithRenters = previousAssigns.map((assign: Assignment) => ({
        ...assign,
        renter: allRenters.find((r: Renter) => r.renter_id === assign.renter_id),
      })).filter((item: any) => item.renter);
      setPreviousAssignments(previousWithRenters);

      // Load bills
      const billsRes = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-ec69e160/bills`,
        { headers }
      );
      const billsData = await billsRes.json();
      const unitBills = (billsData.bills || []).filter((b: Bill) => b.unit_id === unitId);
      setBills(unitBills);

      // Load payments
      const paymentsRes = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-ec69e160/payments`,
        { headers }
      );
      const paymentsData = await paymentsRes.json();
      const unitPayments = (paymentsData.payments || []).filter((p: Payment) => p.unit_id === unitId);
      setPayments(unitPayments);

    } catch (err) {
      setError('তথ্য লোড করতে ব্যর্থ');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const selectedUnit = units.find(u => u.unit_id === selectedUnitId);

  // Filter bills by selected year
  const filteredBills = bills.filter(bill => {
    const billYear = parseInt(bill.month.split('-')[0]);
    return billYear === selectedYear;
  }).sort((a, b) => b.month.localeCompare(a.month));

  // Calculate payment summary for a bill
  const getPaymentSummary = (month: string) => {
    const monthPayments = payments.filter(p => p.month === month);
    const totalPaid = monthPayments.reduce((sum, p) => sum + p.amount_paid, 0);
    return totalPaid;
  };

  // Get available years
  const availableYears = Array.from(new Set(bills.map(b => parseInt(b.month.split('-')[0])))).sort((a, b) => b - a);
  if (availableYears.length === 0) {
    availableYears.push(new Date().getFullYear());
  }

  // Calculate total payments for previous renters
  const getPreviousRenterPaymentSummary = (assignment: Assignment) => {
    const assignmentBills = bills.filter(b => {
      const billDate = b.month;
      const inRange = billDate >= assignment.start_month && (!assignment.end_month || billDate <= assignment.end_month);
      return inRange;
    });

    const totalBill = assignmentBills.reduce((sum, b) => sum + b.total_payable, 0);
    
    const assignmentPayments = payments.filter(p => {
      const paymentDate = p.month;
      const inRange = paymentDate >= assignment.start_month && (!assignment.end_month || paymentDate <= assignment.end_month);
      return inRange;
    });

    const totalPaid = assignmentPayments.reduce((sum, p) => sum + p.amount_paid, 0);

    return { totalBill, totalPaid, balance: totalBill - totalPaid };
  };

  return (
    <div className="size-full overflow-auto bg-gray-50 p-4 md:p-6">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-blue-600">ইউনিট বিস্তারিত</h1>
            <button
              onClick={handleBackToHome}
              className="flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              হোম পেজে যান
            </button>
          </div>
          
          {/* Unit Selector */}
          <div className="max-w-md">
            <label className="block text-gray-700 mb-2">ইউনিট নির্বাচন করুন</label>
            <div className="relative">
              <select
                value={selectedUnitId}
                onChange={(e) => setSelectedUnitId(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 appearance-none pr-10"
              >
                {units.map(unit => (
                  <option key={unit.unit_id} value={unit.unit_id}>
                    ইউনিট {unit.unit_number} - {unit.status === 'Occupied' ? 'ভাড়াটে আছে' : 'খালি'}
                  </option>
                ))}
              </select>
              <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" />
            </div>
          </div>
        </div>

        {loading && (
          <div className="text-center py-8 text-gray-500">তথ্য লোড হচ্ছে...</div>
        )}

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700">
            {error}
          </div>
        )}

        {!loading && selectedUnit && (
          <>
            {/* Current Renter Section */}
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-blue-600">বর্তমান ভাড়াটিয়া</h2>
                {selectedUnit.status === 'Empty' && (
                  <button
                    onClick={() => setShowAddRenterModal(true)}
                    className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                  >
                    <UserPlus className="w-4 h-4" />
                    নতুন ভাড়াটিয়া যোগ করুন
                  </button>
                )}
              </div>

              {currentRenter && currentAssignment ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm text-gray-500 mb-1">পূর্ণ নাম</label>
                      <p className="text-gray-800">{currentRenter.full_name}</p>
                    </div>
                    <div>
                      <label className="block text-sm text-gray-500 mb-1">মোবাইল</label>
                      <p className="text-gray-800">{currentRenter.mobile}</p>
                    </div>
                    <div>
                      <label className="block text-sm text-gray-500 mb-1">ঠিকানা</label>
                      <p className="text-gray-800">{currentRenter.address}</p>
                    </div>
                    <div>
                      <label className="block text-sm text-gray-500 mb-1">এনআইডি নম্বর</label>
                      <p className="text-gray-800">{currentRenter.nid_number}</p>
                    </div>
                    <div>
                      <label className="block text-sm text-gray-500 mb-1">মাসিক ভাড়া</label>
                      <p className="text-gray-800">৳{currentAssignment.monthly_rent.toLocaleString()}</p>
                    </div>
                    <div>
                      <label className="block text-sm text-gray-500 mb-1">শুরুর মাস</label>
                      <p className="text-gray-800">{currentAssignment.start_month}</p>
                    </div>
                    <div>
                      <label className="block text-sm text-gray-500 mb-1">পরিবারের সদস্য সংখ্যা</label>
                      <p className="text-gray-800">{currentRenter.number_of_members} জন</p>
                    </div>
                  </div>

                  {/* Emergency Contact */}
                  <div className="pt-4 border-t">
                    <div className="flex items-center gap-3 mb-3">
                      <button
                        onClick={() => setShowEmergency(!showEmergency)}
                        className="flex items-center gap-2 px-4 py-2 bg-yellow-100 text-yellow-800 rounded-lg hover:bg-yellow-200 transition-colors"
                      >
                        {showEmergency ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        {showEmergency ? 'জরুরি যোগাযোগ লুকান' : 'জরুরি যোগাযোগ দেখুন'}
                      </button>
                      {!currentRenter.emergency_contact_name && (
                        <div className="flex items-center gap-2 text-orange-600 text-sm">
                          <AlertCircle className="w-4 h-4" />
                          জরুরি যোগাযোগ যোগ করা হয়নি
                        </div>
                      )}
                    </div>

                    {showEmergency && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-yellow-50 p-4 rounded-lg">
                        <div>
                          <label className="block text-sm text-gray-500 mb-1">জরুরি যোগাযোগের নাম</label>
                          <p className="text-gray-800">
                            {currentRenter.emergency_contact_name || 'তথ্য নেই'}
                          </p>
                        </div>
                        <div>
                          <label className="block text-sm text-gray-500 mb-1">জরুরি যোগাযোগের মোবাইল</label>
                          <p className="text-gray-800">
                            {currentRenter.emergency_contact_mobile || 'তথ্য নেই'}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  এই ইউনিটে কোনো ভাড়াটিয়া নেই
                </div>
              )}
            </div>

            {/* Billing History */}
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-blue-600">বিলিং ইতিহাস</h2>
                <div className="flex items-center gap-2">
                  <label className="text-gray-700">বছর:</label>
                  <select
                    value={selectedYear}
                    onChange={(e) => setSelectedYear(parseInt(e.target.value))}
                    className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {availableYears.map(year => (
                      <option key={year} value={year}>{year}</option>
                    ))}
                  </select>
                </div>
              </div>

              {filteredBills.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-3 text-left text-gray-700 border-b">মাস</th>
                        <th className="px-4 py-3 text-right text-gray-700 border-b">ভাড়া</th>
                        <th className="px-4 py-3 text-right text-gray-700 border-b">বিদ্যুৎ</th>
                        <th className="px-4 py-3 text-right text-gray-700 border-b">পানি</th>
                        <th className="px-4 py-3 text-right text-gray-700 border-b">বর্জ্য</th>
                        <th className="px-4 py-3 text-right text-gray-700 border-b">পূর্ব বকেয়া</th>
                        <th className="px-4 py-3 text-right text-gray-700 border-b">মোট</th>
                        <th className="px-4 py-3 text-right text-gray-700 border-b">পরিশোধিত</th>
                        <th className="px-4 py-3 text-right text-gray-700 border-b">বাকি</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredBills.map(bill => {
                        const paid = getPaymentSummary(bill.month);
                        const remaining = bill.total_payable - paid;
                        return (
                          <tr key={bill.month} className="hover:bg-gray-50">
                            <td className="px-4 py-3 border-b text-gray-700">{bill.month}</td>
                            <td className="px-4 py-3 border-b text-right text-gray-700">৳{bill.rent_amount.toLocaleString()}</td>
                            <td className="px-4 py-3 border-b text-right text-gray-700">৳{bill.electric_bill.toFixed(2)}</td>
                            <td className="px-4 py-3 border-b text-right text-gray-700">৳{bill.water_bill.toFixed(2)}</td>
                            <td className="px-4 py-3 border-b text-right text-gray-700">৳{bill.waste_bill.toFixed(2)}</td>
                            <td className="px-4 py-3 border-b text-right text-gray-700">৳{bill.previous_due.toFixed(2)}</td>
                            <td className="px-4 py-3 border-b text-right text-gray-700 font-medium">৳{bill.total_payable.toFixed(2)}</td>
                            <td className="px-4 py-3 border-b text-right text-green-600">৳{paid.toFixed(2)}</td>
                            <td className="px-4 py-3 border-b text-right text-red-600">৳{remaining.toFixed(2)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  {selectedYear} সালে কোনো বিল নেই
                </div>
              )}
            </div>

            {/* Previous Renters */}
            {previousAssignments.length > 0 && (
              <div className="bg-white rounded-lg shadow p-6">
                <h2 className="text-blue-600 mb-4">পূর্ববর্তী ভাড়াটিয়া (শেষ ২৪ মাস)</h2>
                <div className="space-y-4">
                  {previousAssignments.map((item) => {
                    const summary = getPreviousRenterPaymentSummary(item);
                    return (
                      <div key={item.assignment_id} className="border border-gray-200 rounded-lg p-4 bg-gray-50">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-3">
                          <div>
                            <label className="block text-sm text-gray-500 mb-1">নাম</label>
                            <p className="text-gray-800">{item.renter.full_name}</p>
                          </div>
                          <div>
                            <label className="block text-sm text-gray-500 mb-1">সময়কাল</label>
                            <p className="text-gray-800">{item.start_month} → {item.end_month || 'চলমান'}</p>
                          </div>
                          <div>
                            <label className="block text-sm text-gray-500 mb-1">মাসিক ভাড়া</label>
                            <p className="text-gray-800">৳{item.monthly_rent.toLocaleString()}</p>
                          </div>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-3">
                          <div>
                            <label className="block text-sm text-gray-500 mb-1">মোবাইল</label>
                            <p className="text-gray-800">{item.renter.mobile}</p>
                          </div>
                          <div>
                            <label className="block text-sm text-gray-500 mb-1">এনআইডি</label>
                            <p className="text-gray-800">{item.renter.nid_number}</p>
                          </div>
                          <div>
                            <label className="block text-sm text-gray-500 mb-1">পরিবারের সদস্য</label>
                            <p className="text-gray-800">{item.renter.number_of_members} জন</p>
                          </div>
                        </div>
                        <div className="pt-3 border-t grid grid-cols-1 md:grid-cols-3 gap-4">
                          <div>
                            <label className="block text-sm text-gray-500 mb-1">মোট বিল</label>
                            <p className="text-gray-800">৳{summary.totalBill.toFixed(2)}</p>
                          </div>
                          <div>
                            <label className="block text-sm text-gray-500 mb-1">মোট পরিশোধিত</label>
                            <p className="text-green-600">৳{summary.totalPaid.toFixed(2)}</p>
                          </div>
                          <div>
                            <label className="block text-sm text-gray-500 mb-1">ব্যালেন্স</label>
                            <p className={summary.balance > 0 ? 'text-red-600' : 'text-green-600'}>
                              ৳{summary.balance.toFixed(2)}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Add New Renter Modal */}
      {showAddRenterModal && selectedUnit?.status === 'Empty' && (
        <AddRenterModal
          unitId={selectedUnitId}
          onClose={() => setShowAddRenterModal(false)}
          onSuccess={() => {
            setShowAddRenterModal(false);
            loadUnitData(selectedUnitId);
            loadUnits();
          }}
        />
      )}
    </div>
  );
}

// Add Renter Modal Component
interface AddRenterModalProps {
  unitId: string;
  onClose: () => void;
  onSuccess: () => void;
}

function AddRenterModal({ unitId, onClose, onSuccess }: AddRenterModalProps) {
  const [formData, setFormData] = useState({
    full_name: '',
    address: '',
    mobile: '',
    nid_number: '',
    number_of_members: 1,
    emergency_contact_name: '',
    emergency_contact_mobile: '',
    monthly_rent: 0,
    start_month: '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    // Set default start month to current month
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    setFormData(prev => ({ ...prev, start_month: `${year}-${month}` }));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validation
    if (!formData.full_name || !formData.mobile || !formData.nid_number || !formData.address) {
      setError('দয়া করে সকল প্রয়োজনীয় তথ্য পূরণ করুন');
      return;
    }

    if (formData.monthly_rent <= 0) {
      setError('মাসিক ভাড়া শূন্যের চেয়ে বেশি হতে হবে');
      return;
    }

    if (!formData.start_month) {
      setError('শুরুর মাস নির্বাচন করুন');
      return;
    }

    setSaving(true);
    setError('');

    try {
      const authToken = localStorage.getItem('access_token');
      const headers = {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authToken || publicAnonKey}`,
      };

      // Create renter
      const renterId = `renter-${Date.now()}`;
      const renterData = {
        renter_id: renterId,
        full_name: formData.full_name,
        address: formData.address,
        mobile: formData.mobile,
        nid_number: formData.nid_number,
        number_of_members: formData.number_of_members,
        emergency_contact_name: formData.emergency_contact_name || undefined,
        emergency_contact_mobile: formData.emergency_contact_mobile || undefined,
      };

      const renterRes = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-ec69e160/renters`,
        {
          method: 'POST',
          headers,
          body: JSON.stringify(renterData),
        }
      );

      if (!renterRes.ok) {
        throw new Error('ভাড়াটিয়া তৈরি করতে ব্যর্থ');
      }

      // Create assignment
      const assignmentId = `assignment-${Date.now()}`;
      const assignmentData = {
        assignment_id: assignmentId,
        unit_id: unitId,
        renter_id: renterId,
        start_month: formData.start_month,
        monthly_rent: formData.monthly_rent,
        is_active: true,
      };

      const assignRes = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-ec69e160/assignments`,
        {
          method: 'POST',
          headers,
          body: JSON.stringify(assignmentData),
        }
      );

      if (!assignRes.ok) {
        throw new Error('বরাদ্দ তৈরি করতে ব্যর্থ');
      }

      // Update unit status to Occupied
      const getUnitRes = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-ec69e160/units`,
        { headers }
      );
      const unitsData = await getUnitRes.json();
      const unit = unitsData.units?.find((u: any) => u.unit_id === unitId);

      if (unit) {
        await fetch(
          `https://${projectId}.supabase.co/functions/v1/make-server-ec69e160/units/${unitId}`,
          {
            method: 'PUT',
            headers,
            body: JSON.stringify({
              ...unit,
              status: 'Occupied',
            }),
          }
        );
      }

      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'তথ্য সংরক্ষণ করতে ব্যর্থ');
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <h2 className="text-blue-600 mb-6">নতুন ভাড়াটিয়া যোগ করুন</h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-gray-700 mb-2">
                  পূর্ণ নাম <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.full_name}
                  onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>

              <div>
                <label className="block text-gray-700 mb-2">
                  মোবাইল <span className="text-red-500">*</span>
                </label>
                <input
                  type="tel"
                  value={formData.mobile}
                  onChange={(e) => setFormData({ ...formData, mobile: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>

              <div>
                <label className="block text-gray-700 mb-2">
                  এনআইডি নম্বর <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.nid_number}
                  onChange={(e) => setFormData({ ...formData, nid_number: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>

              <div>
                <label className="block text-gray-700 mb-2">
                  পরিবারের সদস্য সংখ্যা <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  value={formData.number_of_members}
                  onChange={(e) => setFormData({ ...formData, number_of_members: parseInt(e.target.value) || 1 })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  min="1"
                  required
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-gray-700 mb-2">
                  ঠিকানা <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  rows={2}
                  required
                />
              </div>

              <div>
                <label className="block text-gray-700 mb-2">
                  মাসিক ভাড়া (টাকা) <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  value={formData.monthly_rent || ''}
                  onChange={(e) => setFormData({ ...formData, monthly_rent: parseFloat(e.target.value) || 0 })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  min="0"
                  step="0.01"
                  required
                />
              </div>

              <div>
                <label className="block text-gray-700 mb-2">
                  শুরুর মাস <span className="text-red-500">*</span>
                </label>
                <input
                  type="month"
                  value={formData.start_month}
                  onChange={(e) => setFormData({ ...formData, start_month: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>

              <div>
                <label className="block text-gray-700 mb-2">জরুরি যোগাযোগের নাম</label>
                <input
                  type="text"
                  value={formData.emergency_contact_name}
                  onChange={(e) => setFormData({ ...formData, emergency_contact_name: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-gray-700 mb-2">জরুরি যোগাযোগের মোবাইল</label>
                <input
                  type="tel"
                  value={formData.emergency_contact_mobile}
                  onChange={(e) => setFormData({ ...formData, emergency_contact_mobile: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            {error && (
              <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
                {error}
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="px-6 py-2 border border-gray-300 rounded-lg hover:bg-gray-100 transition-colors"
                disabled={saving}
              >
                বাতিল
              </button>
              <button
                type="submit"
                className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50"
                disabled={saving}
              >
                {saving ? 'সংরক্ষণ হচ্ছে...' : 'সংরক্ষণ করুন'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}