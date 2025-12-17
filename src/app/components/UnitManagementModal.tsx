import { useState, useEffect } from 'react';
import { X, User, Phone, MapPin, Users, Calendar, Edit, Trash2, Plus, AlertTriangle } from 'lucide-react';
import { projectId, publicAnonKey } from '../../../utils/supabase/info';
import { fetchWithAuth } from '../utils/auth';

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

interface Payment {
  payment_id: string;
  month: string;
  unit_id: string;
  amount_paid: number;
  payment_date: string;
  notes?: string;
}

interface LedgerRow {
  month: string;
  readingDate: string | null;
  electricUnit: number;
  roomRent: number;
  electricBill: number;
  waterBill: number;
  wasteBill: number;
  monthlyTotal: number;
  previousDue: number;
  totalPayable: number;
  paidAmount: number;
  paymentDate: string | null;
  balance: number;
}

interface UnitManagementModalProps {
  isOpen: boolean;
  onClose: () => void;
  unitId: string;
  unitNumber: string;
}

export function UnitManagementModal({ isOpen, onClose, unitId, unitNumber }: UnitManagementModalProps) {
  const [activeTab, setActiveTab] = useState<'current' | 'history'>('current');
  const [currentRenter, setCurrentRenter] = useState<Renter | null>(null);
  const [currentAssignment, setCurrentAssignment] = useState<RenterAssignment | null>(null);
  const [ledgerData, setLedgerData] = useState<LedgerRow[]>([]);
  const [previousRenters, setPreviousRenters] = useState<Array<{ renter: Renter; assignment: RenterAssignment }>>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  // Edit mode
  const [isEditing, setIsEditing] = useState(false);
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [showCloseConfirm, setShowCloseConfirm] = useState(false);
  
  // Form states
  const [formData, setFormData] = useState({
    full_name: '',
    address: '',
    mobile: '',
    nid_number: '',
    number_of_members: '',
    emergency_contact_name: '',
    emergency_contact_mobile: '',
    monthly_rent: '',
    move_in_date: '',
  });

  useEffect(() => {
    if (isOpen) {
      loadData();
    }
  }, [isOpen, unitId]);

  const loadData = async () => {
    setLoading(true);
    setError('');
    
    try {
      // Load renters using fetchWithAuth
      const rentersRes = await fetchWithAuth(
        `https://${projectId}.supabase.co/functions/v1/make-server-ec69e160/renters`
      );
      const rentersData = await rentersRes.json();
      const allRenters = rentersData.renters || [];

      // Load assignments using fetchWithAuth
      const assignmentsRes = await fetchWithAuth(
        `https://${projectId}.supabase.co/functions/v1/make-server-ec69e160/assignments`
      );
      const assignmentsData = await assignmentsRes.json();
      const allAssignments = assignmentsData.assignments || [];

      // Find current assignment
      const currentAssignment = allAssignments.find((a: RenterAssignment) => 
        a.unit_id === unitId && a.is_active
      );
      
      if (currentAssignment) {
        const renter = allRenters.find((r: Renter) => r.renter_id === currentAssignment.renter_id);
        setCurrentRenter(renter || null);
        setCurrentAssignment(currentAssignment);
      } else {
        setCurrentRenter(null);
        setCurrentAssignment(null);
        // Automatically show add rentee form for empty units
        setIsAddingNew(true);
      }

      // Find previous assignments
      const previousAssignments = allAssignments.filter((a: RenterAssignment) => 
        a.unit_id === unitId && !a.is_active
      );
      
      const previousRentersData = previousAssignments.map((assignment: RenterAssignment) => {
        const renter = allRenters.find((r: Renter) => r.renter_id === assignment.renter_id);
        return { renter: renter!, assignment };
      }).filter(item => item.renter);
      
      setPreviousRenters(previousRentersData);

      // Load ledger for last 12 months
      await loadLedger();
      
    } catch (err) {
      setError('তথ্য লোড করতে ব্যর্থ');
      console.error('Error loading unit data:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadLedger = async () => {
    try {
      // Load bills using fetchWithAuth
      const billsRes = await fetchWithAuth(
        `https://${projectId}.supabase.co/functions/v1/make-server-ec69e160/bills`
      );
      const billsData = await billsRes.json();
      const allBills = billsData.bills || [];

      // Load payments using fetchWithAuth
      const paymentsRes = await fetchWithAuth(
        `https://${projectId}.supabase.co/functions/v1/make-server-ec69e160/payments`
      );
      const paymentsData = await paymentsRes.json();
      const allPayments = paymentsData.payments || [];

      // Generate last 12 months
      const months = [];
      const now = new Date();
      for (let i = 11; i >= 0; i--) {
        const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const monthStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
        months.push(monthStr);
      }

      // Build ledger iteratively (not with map) to avoid temporal dead zone
      const ledger: LedgerRow[] = [];
      
      for (let index = 0; index < months.length; index++) {
        const month = months[index];
        const bill = allBills.find((b: MonthlyBill) => b.unit_id === unitId && b.month === month);
        const payments = allPayments.filter((p: Payment) => p.unit_id === unitId && p.month === month);
        const paidAmount = payments.reduce((sum, p) => sum + p.amount_paid, 0);

        // Calculate previous due from previous month's balance
        let previousDue = 0;
        if (index > 0) {
          previousDue = ledger[index - 1].balance;
        } else if (bill) {
          previousDue = bill.previous_due || 0;
        }

        const roomRent = bill?.rent_amount || 0;
        const electricUnits = bill?.electric_units || 0; // This already includes water units from backend
        const electricBill = bill?.electric_bill || 0;
        const waterBill = bill?.water_bill || 0;
        const wasteBill = bill?.waste_bill || 0;
        
        // Calculate monthly total as sum of rent + electric + waste
        const monthlyTotal = roomRent + electricBill + wasteBill;
        
        // Total payable = monthly total + previous due
        const totalPayable = monthlyTotal + previousDue;
        
        // Remaining balance after payments
        const balance = Math.max(0, totalPayable - paidAmount); // Never show negative

        ledger.push({
          month,
          readingDate: null,
          electricUnit: Math.round(electricUnits), // Combined electric + water units
          roomRent: Math.round(roomRent),
          electricBill: Math.round(electricBill),
          waterBill: Math.round(waterBill),
          wasteBill: Math.round(wasteBill),
          monthlyTotal: Math.round(monthlyTotal),
          previousDue: Math.round(previousDue),
          totalPayable: Math.round(totalPayable),
          paidAmount: Math.round(paidAmount),
          paymentDate: payments.length > 0 ? payments[0].payment_date : null,
          balance: Math.round(balance),
        });
      }

      setLedgerData(ledger.reverse()); // Show latest month first
    } catch (err) {
      console.error('Error loading ledger:', err);
    }
  };

  const handleEdit = () => {
    if (currentRenter && currentAssignment) {
      setFormData({
        full_name: currentRenter.full_name || '',
        address: currentRenter.address || '',
        mobile: currentRenter.mobile || '',
        nid_number: currentRenter.nid_number || '',
        number_of_members: currentRenter.number_of_members?.toString() || '',
        emergency_contact_name: currentRenter.emergency_contact_name || '',
        emergency_contact_mobile: currentRenter.emergency_contact_mobile || '',
        monthly_rent: currentAssignment.monthly_rent?.toString() || '',
        move_in_date: currentAssignment.move_in_date || '',
      });
      setIsEditing(true);
    }
  };

  const handleAddNew = () => {
    setFormData({
      full_name: '',
      address: '',
      mobile: '',
      nid_number: '',
      number_of_members: '',
      emergency_contact_name: '',
      emergency_contact_mobile: '',
      monthly_rent: '',
      move_in_date: new Date().toISOString().split('T')[0],
    });
    setIsAddingNew(true);
  };

  const handleSaveRenter = async () => {
    if (!formData.full_name || !formData.mobile || !formData.monthly_rent) {
      setError('নাম, মোবাইল এবং মাসিক ভাড়া আবশ্যক');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      if (isEditing && currentRenter && currentAssignment) {
        // Update existing renter
        const renterData = {
          renter_id: currentRenter.renter_id, // Include renter_id
          full_name: formData.full_name,
          address: formData.address,
          mobile: formData.mobile,
          nid_number: formData.nid_number || null,
          number_of_members: formData.number_of_members ? parseInt(formData.number_of_members) : null,
          emergency_contact_name: formData.emergency_contact_name || null,
          emergency_contact_mobile: formData.emergency_contact_mobile || null,
        };

        const renterResponse = await fetchWithAuth(
          `https://${projectId}.supabase.co/functions/v1/make-server-ec69e160/renters/${currentRenter.renter_id}`,
          {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(renterData),
          }
        );

        if (!renterResponse.ok) {
          throw new Error('Failed to update renter information');
        }

        // Update assignment if rent changed
        if (currentAssignment.monthly_rent !== parseInt(formData.monthly_rent)) {
          const assignmentData = {
            assignment_id: currentAssignment.assignment_id,
            unit_id: currentAssignment.unit_id,
            renter_id: currentAssignment.renter_id,
            monthly_rent: parseInt(formData.monthly_rent),
            start_month: currentAssignment.start_month,
            is_active: currentAssignment.is_active,
          };

          const assignmentResponse = await fetchWithAuth(
            `https://${projectId}.supabase.co/functions/v1/make-server-ec69e160/assignments/${currentAssignment.assignment_id}`,
            {
              method: 'PUT',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify(assignmentData),
            }
          );

          if (!assignmentResponse.ok) {
            throw new Error('Failed to update monthly rent');
          }
        }

        setSuccess('ভাড়াটের তথ্য আপডেট করা হয়েছে');
        setIsEditing(false);
      } else if (isAddingNew) {
        // Create new renter
        const renterId = `renter-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        const renterData = {
          renter_id: renterId,
          full_name: formData.full_name,
          address: formData.address,
          mobile: formData.mobile,
          nid_number: formData.nid_number || null,
          number_of_members: formData.number_of_members ? parseInt(formData.number_of_members) : null,
          emergency_contact_name: formData.emergency_contact_name || null,
          emergency_contact_mobile: formData.emergency_contact_mobile || null,
        };

        await fetchWithAuth(
          `https://${projectId}.supabase.co/functions/v1/make-server-ec69e160/renters`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(renterData),
          }
        );

        // Create assignment
        const assignmentId = `assignment-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        const assignmentData = {
          assignment_id: assignmentId,
          unit_id: unitId,
          renter_id: renterId,
          monthly_rent: parseInt(formData.monthly_rent),
          move_in_date: formData.move_in_date,
          is_active: true,
        };

        await fetchWithAuth(
          `https://${projectId}.supabase.co/functions/v1/make-server-ec69e160/assignments`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(assignmentData),
          }
        );

        setSuccess('নতুন ভাড়াটে যোগ করা হয়েছে');
        setIsAddingNew(false);
      }

      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'সংরক্ষণ করতে ব্যর্থ');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleCloseRenter = async () => {
    if (!currentAssignment) return;

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      // First, check for any outstanding balance in the latest ledger entry
      const latestLedger = ledgerData.length > 0 ? ledgerData[0] : null;
      const outstandingDue = latestLedger?.balance || 0;

      // Close assignment using fetchWithAuth
      await fetchWithAuth(
        `https://${projectId}.supabase.co/functions/v1/make-server-ec69e160/assignments/${currentAssignment.assignment_id}`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            is_active: false,
            move_out_date: new Date().toISOString().split('T')[0],
          }),
        }
      );

      // If there's outstanding due, create a payment entry for tracking
      if (outstandingDue > 0 && latestLedger) {
        const paymentId = `payment-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        const paymentData = {
          payment_id: paymentId,
          month: latestLedger.month,
          unit_id: unitId,
          amount_paid: 0, // No payment yet, just tracking the due
          payment_date: new Date().toISOString().split('T')[0],
          notes: `Outstanding due when closing rentee: ${currentRenter?.full_name}`,
        };

        // Add to payments table for tracking
        await fetchWithAuth(
          `https://${projectId}.supabase.co/functions/v1/make-server-ec69e160/payments`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(paymentData),
          }
        );
      }

      // Update unit status to Empty
      await fetchWithAuth(
        `https://${projectId}.supabase.co/functions/v1/make-server-ec69e160/units/${unitId}`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            status: 'Empty',
          }),
        }
      );

      if (outstandingDue > 0) {
        setSuccess(`ভাড়াটে বন্ধ করা হয়েছে। বকেয়া ৳${outstandingDue.toFixed(2)} পেমেন্ট পেজে যোগ করা হয়েছে।`);
      } else {
        setSuccess('ভাড়াটে বন্ধ করা হয়েছে');
      }
      setShowCloseConfirm(false);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'বন্ধ করতে ব্যর্থ');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const formatMonth = (month: string) => {
    const [year, monthNum] = month.split('-');
    const monthNames = ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অ্টোবর', 'নভেম্বর', 'ডিসেম্বর'];
    return `${monthNames[parseInt(monthNum) - 1]} ${year}`;
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-6xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="p-6 border-b border-gray-200 flex items-center justify-between bg-blue-50">
          <div>
            <h2 className="text-blue-600">ইউনিট {unitNumber} - বিস্তারিত</h2>
            <p className="text-sm text-gray-600 mt-1">ভাড়াটে ও লেজার ম্যানেজমেন্ট</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="w-6 h-6 text-gray-600" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-gray-200">
          <button
            onClick={() => setActiveTab('current')}
            className={`flex-1 px-6 py-3 text-center transition-colors ${
              activeTab === 'current'
                ? 'border-b-2 border-blue-600 text-blue-600 font-medium'
                : 'text-gray-600 hover:bg-gray-50'
            }`}
          >
            বর্তমান ভাড়াটে ও লেজার
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`flex-1 px-6 py-3 text-center transition-colors ${
              activeTab === 'history'
                ? 'border-b-2 border-blue-600 text-blue-600 font-medium'
                : 'text-gray-600 hover:bg-gray-50'
            }`}
          >
            পূর্ববর্তী ভাড়াটে
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-auto p-6">
          {loading && (
            <div className="text-center py-8 text-gray-500">লোড হচ্ছে...</div>
          )}

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700 mb-4">
              {error}
            </div>
          )}

          {success && (
            <div className="bg-green-50 border border-green-200 rounded-lg p-4 text-green-700 mb-4">
              {success}
            </div>
          )}

          {!loading && activeTab === 'current' && (
            <div className="space-y-6">
              {/* Current Renter Info */}
              <div className="bg-white border border-gray-200 rounded-lg p-6">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-4">
                  <h3 className="text-gray-800 flex items-center gap-2">
                    <User className="w-5 h-5" />
                    বর্তমান ভাড়াটে তথ্য
                  </h3>
                  
                  {/* Action buttons - Desktop: right aligned, Mobile: bottom of section */}
                  {currentRenter && !isEditing && !isAddingNew && (
                    <div className="flex gap-2 md:order-2 order-last self-stretch md:self-auto">
                      <button
                        onClick={handleEdit}
                        className="flex-1 md:flex-none flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm"
                      >
                        <Edit className="w-4 h-4" />
                        সম্পাদনা
                      </button>
                      <button
                        onClick={() => setShowCloseConfirm(true)}
                        className="flex-1 md:flex-none flex items-center justify-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm"
                      >
                        <Trash2 className="w-4 h-4" />
                        বন্ধ করুন
                      </button>
                    </div>
                  )}
                  {!currentRenter && !isAddingNew && (
                    <button
                      onClick={handleAddNew}
                      className="flex items-center justify-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm self-stretch md:self-auto"
                    >
                      <Plus className="w-4 h-4" />
                      নতুন ভাড়াটে যোগ করুন
                    </button>
                  )}
                </div>

                {currentRenter && !isEditing && !isAddingNew ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                    <div className="flex items-start gap-2">
                      <User className="w-4 h-4 text-gray-400 mt-0.5" />
                      <div>
                        <p className="text-gray-600">নাম</p>
                        <p className="font-medium">{currentRenter.full_name}</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-2">
                      <Phone className="w-4 h-4 text-gray-400 mt-0.5" />
                      <div>
                        <p className="text-gray-600">মোবাইল</p>
                        <p className="font-medium">{currentRenter.mobile}</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-2">
                      <MapPin className="w-4 h-4 text-gray-400 mt-0.5" />
                      <div>
                        <p className="text-gray-600">ঠিকানা</p>
                        <p className="font-medium">{currentRenter.address || '-'}</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-2">
                      <Users className="w-4 h-4 text-gray-400 mt-0.5" />
                      <div>
                        <p className="text-gray-600">সদস্য সংখ্যা</p>
                        <p className="font-medium">{currentRenter.number_of_members || '-'}</p>
                      </div>
                    </div>
                    {currentAssignment && (
                      <>
                        <div key="move-in-date" className="flex items-start gap-2">
                          <Calendar className="w-4 h-4 text-gray-400 mt-0.5" />
                          <div>
                            <p className="text-gray-600">প্রবেশ তারিখ</p>
                            <p className="font-medium">{new Date(currentAssignment.move_in_date).toLocaleDateString('bn-BD')}</p>
                          </div>
                        </div>
                        <div key="monthly-rent" className="flex items-start gap-2">
                          <span className="text-gray-600">মাসিক ভাড়া:</span>
                          <span className="font-medium">৳{currentAssignment.monthly_rent}</span>
                        </div>
                      </>
                    )}
                  </div>
                ) : (isEditing || isAddingNew) ? (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm text-gray-700 mb-2">নাম *</label>
                        <input
                          type="text"
                          value={formData.full_name}
                          onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block text-sm text-gray-700 mb-2">মোবাইল *</label>
                        <input
                          type="text"
                          value={formData.mobile}
                          onChange={(e) => setFormData({ ...formData, mobile: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block text-sm text-gray-700 mb-2">ঠিকানা</label>
                        <input
                          type="text"
                          value={formData.address}
                          onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block text-sm text-gray-700 mb-2">এনআইডি নম্বর</label>
                        <input
                          type="text"
                          value={formData.nid_number}
                          onChange={(e) => setFormData({ ...formData, nid_number: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block text-sm text-gray-700 mb-2">সদস্য সংখ্যা</label>
                        <input
                          type="number"
                          value={formData.number_of_members}
                          onChange={(e) => setFormData({ ...formData, number_of_members: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block text-sm text-gray-700 mb-2">মাসিক ভাড়া *</label>
                        <input
                          type="number"
                          value={formData.monthly_rent}
                          onChange={(e) => setFormData({ ...formData, monthly_rent: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                      {isAddingNew && (
                        <div>
                          <label className="block text-sm text-gray-700 mb-2">প্রবেশ তারিখ</label>
                          <input
                            type="date"
                            value={formData.move_in_date}
                            onChange={(e) => setFormData({ ...formData, move_in_date: e.target.value })}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                        </div>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={handleSaveRenter}
                        disabled={loading}
                        className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50"
                      >
                        সংরক্ষণ করুন
                      </button>
                      <button
                        onClick={() => {
                          setIsEditing(false);
                          setIsAddingNew(false);
                          setError('');
                        }}
                        className="px-6 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400 transition-colors"
                      >
                        বাতিল
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    <User className="w-12 h-12 mx-auto text-gray-300 mb-2" />
                    <p>কোনো ভাড়াটে নেই</p>
                  </div>
                )}
              </div>

              {/* Monthly Ledger */}
              {ledgerData.length > 0 && (
                <div className="bg-white border border-gray-200 rounded-lg p-6">
                  <h3 className="text-gray-800 mb-4">মাসিক লেজার (শেষ ১২ মাস)</h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-3 py-2 text-left text-gray-700 border-b">মাস</th>
                          <th className="px-3 py-2 text-right text-gray-700 border-b">রুম ভাড়া</th>
                          <th className="px-3 py-2 text-right text-gray-700 border-b">বিদ্যুৎ ইউনিট</th>
                          <th className="px-3 py-2 text-right text-gray-700 border-b">বিদ্যুৎ বিল</th>
                          <th className="px-3 py-2 text-right text-gray-700 border-b">মাসিক মোট</th>
                          <th className="px-3 py-2 text-right text-gray-700 border-b">পূর্ব বকেয়া</th>
                          <th className="px-3 py-2 text-right text-gray-700 border-b">মোট</th>
                          <th className="px-3 py-2 text-right text-gray-700 border-b">পরিশোধিত</th>
                          <th className="px-3 py-2 text-right text-gray-700 border-b">ব্যালেন্স</th>
                        </tr>
                      </thead>
                      <tbody>
                        {ledgerData.map((row) => (
                          <tr key={row.month} className="hover:bg-gray-50">
                            <td className="px-3 py-2 border-b text-gray-700 whitespace-nowrap">
                              {formatMonth(row.month)}
                            </td>
                            <td className="px-3 py-2 border-b text-right text-gray-700">৳{row.roomRent}</td>
                            <td className="px-3 py-2 border-b text-right text-gray-700">{row.electricUnit}</td>
                            <td className="px-3 py-2 border-b text-right text-gray-700">৳{row.electricBill}</td>
                            <td className="px-3 py-2 border-b text-right text-gray-700 font-medium">৳{row.monthlyTotal}</td>
                            <td className="px-3 py-2 border-b text-right text-orange-600">৳{row.previousDue}</td>
                            <td className="px-3 py-2 border-b text-right text-blue-600 font-medium">৳{row.totalPayable}</td>
                            <td className="px-3 py-2 border-b text-right text-green-600">৳{row.paidAmount}</td>
                            <td className="px-3 py-2 border-b text-right text-red-600 font-medium">৳{row.balance}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {!loading && activeTab === 'history' && (
            <div className="space-y-4">
              {previousRenters.length > 0 ? (
                previousRenters.map(({ renter, assignment }) => (
                  <div key={assignment.assignment_id} className="bg-white border border-gray-200 rounded-lg p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <h3 className="text-gray-800 font-medium">{renter.full_name}</h3>
                        <p className="text-sm text-gray-600">{renter.mobile}</p>
                      </div>
                      <div className="text-right text-sm">
                        <p className="text-gray-600">প্রবেশ: {new Date(assignment.move_in_date).toLocaleDateString('bn-BD')}</p>
                        {assignment.move_out_date && (
                          <p className="text-gray-600">প্রস্থান: {new Date(assignment.move_out_date).toLocaleDateString('bn-BD')}</p>
                        )}
                        <p className="text-gray-700 font-medium mt-1">মাসিক ভাড়া: ৳{assignment.monthly_rent}</p>
                      </div>
                    </div>
                    {renter.address && (
                      <p className="text-sm text-gray-600">ঠিকানা: {renter.address}</p>
                    )}
                  </div>
                ))
              ) : (
                <div className="text-center py-12 text-gray-500">
                  <AlertTriangle className="w-12 h-12 mx-auto text-gray-300 mb-2" />
                  <p>কোনো পূর্ববর্তী ভাড়াটে নেই</p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Close Confirmation Modal */}
        {showCloseConfirm && (
          <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-lg p-6 max-w-md">
              <div className="flex items-center gap-3 text-orange-600 mb-4">
                <AlertTriangle className="w-6 h-6" />
                <h3>নিশ্চিত করুন</h3>
              </div>
              <p className="text-gray-700 mb-6">
                আপনি কি নিশ্চিত যে আপনি এই ভাড়াটে বন্ধ করতে চান?
              </p>
              <div className="flex gap-3 justify-end">
                <button
                  onClick={() => setShowCloseConfirm(false)}
                  className="px-4 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400 transition-colors"
                >
                  বাতিল
                </button>
                <button
                  onClick={handleCloseRenter}
                  disabled={loading}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50"
                >
                  {loading ? 'বন্ধ হচ্ছে...' : 'হ্যাঁ, বন্ধ করুন'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}