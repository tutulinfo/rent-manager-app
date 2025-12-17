import { useState, useEffect } from 'react';
import { X, Save } from 'lucide-react';
import { projectId, publicAnonKey } from '../../../utils/supabase/info';
import { fetchWithAuth } from '../utils/auth';

interface Unit {
  unit_id: string;
  unit_number: string;
}

interface MonthlyBill {
  bill_id?: string;
  month: string;
  unit_id: string;
  total_payable: number;
  total_bill_amount: number;
  previous_due: number;
}

interface Payment {
  payment_id?: string;
  month: string;
  unit_id: string;
  amount_paid: number;
  payment_date: string;
}

interface PaymentRow {
  unit: Unit;
  bill: MonthlyBill | null;
  payments: Payment[];
  totalPaid: number;
  balance: number;
}

interface PaymentsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function PaymentsModal({ isOpen, onClose }: PaymentsModalProps) {
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const today = new Date();
    return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
  });
  
  const [paymentData, setPaymentData] = useState<PaymentRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [editingUnitId, setEditingUnitId] = useState<string | null>(null);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentDate, setPaymentDate] = useState(() => new Date().toISOString().split('T')[0]);

  useEffect(() => {
    if (isOpen) {
      loadPaymentData();
    }
  }, [isOpen, selectedMonth]);

  const loadPaymentData = async () => {
    setLoading(true);
    setError('');

    try {
      // Calculate billing month (previous month from selected)
      const [year, month] = selectedMonth.split('-').map(Number);
      let billingMonth = month - 1;
      let billingYear = year;
      if (billingMonth === 0) {
        billingMonth = 12;
        billingYear -= 1;
      }
      const billingMonthStr = `${billingYear}-${String(billingMonth).padStart(2, '0')}`;

      // Fetch data using fetchWithAuth
      const [unitsRes, billsRes, paymentsRes] = await Promise.all([
        fetchWithAuth(`https://${projectId}.supabase.co/functions/v1/make-server-ec69e160/units`),
        fetchWithAuth(`https://${projectId}.supabase.co/functions/v1/make-server-ec69e160/bills?month=${billingMonthStr}`),
        fetchWithAuth(`https://${projectId}.supabase.co/functions/v1/make-server-ec69e160/payments?month=${billingMonthStr}`),
      ]);

      if (!unitsRes.ok || !billsRes.ok || !paymentsRes.ok) {
        throw new Error('ডেটা লোড করতে ব্যর্থ');
      }

      const unitsData = await unitsRes.json();
      const billsData = await billsRes.json();
      const paymentsData = await paymentsRes.json();

      const units: Unit[] = unitsData.units || [];
      const bills: MonthlyBill[] = billsData.bills || [];
      const payments: Payment[] = paymentsData.payments || [];

      // Build payment rows
      const rows: PaymentRow[] = units.map(unit => {
        const bill = bills.find(b => b.unit_id === unit.unit_id);
        const unitPayments = payments.filter(p => p.unit_id === unit.unit_id);
        const totalPaid = unitPayments.reduce((sum, p) => sum + p.amount_paid, 0);
        const balance = (bill?.total_payable || 0) - totalPaid;

        return {
          unit,
          bill,
          payments: unitPayments,
          totalPaid,
          balance,
        };
      });

      // Sort by unit number
      rows.sort((a, b) => {
        const numA = parseInt(a.unit.unit_number);
        const numB = parseInt(b.unit.unit_number);
        return numA - numB;
      });

      setPaymentData(rows);
    } catch (err) {
      console.error('Error loading payment data:', err);
      setError(err instanceof Error ? err.message : 'ডেটা লোড করতে সমস্যা হয়েছে');
    } finally {
      setLoading(false);
    }
  };

  const handleAddPayment = (unitId: string, currentBalance: number) => {
    setEditingUnitId(unitId);
    setPaymentAmount(currentBalance > 0 ? currentBalance.toString() : '');
    setPaymentDate(new Date().toISOString().split('T')[0]);
  };

  const handleSavePayment = async (unitId: string) => {
    if (!paymentAmount || parseFloat(paymentAmount) <= 0) {
      setError('সঠিক পরিমাণ লিখুন');
      return;
    }

    setLoading(true);
    setError('');

    try {
      // Calculate billing month
      const [year, month] = selectedMonth.split('-').map(Number);
      let billingMonth = month - 1;
      let billingYear = year;
      if (billingMonth === 0) {
        billingMonth = 12;
        billingYear -= 1;
      }
      const billingMonthStr = `${billingYear}-${String(billingMonth).padStart(2, '0')}`;

      const paymentId = `payment-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      const paymentData = {
        payment_id: paymentId,
        month: billingMonthStr,
        unit_id: unitId,
        amount_paid: parseFloat(paymentAmount),
        payment_date: paymentDate,
      };

      const response = await fetchWithAuth(
        `https://${projectId}.supabase.co/functions/v1/make-server-ec69e160/payments`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(paymentData),
        }
      );

      if (!response.ok) {
        throw new Error('পেমেন্ট সংরক্ষণ করতে ব্যর্থ');
      }

      setEditingUnitId(null);
      setPaymentAmount('');
      await loadPaymentData();
    } catch (err) {
      console.error('Error saving payment:', err);
      setError(err instanceof Error ? err.message : 'পেমেন্ট সংরক্ষণ করতে সমস্যা হয়েছে');
    } finally {
      setLoading(false);
    }
  };

  const formatMonth = (monthStr: string) => {
    const [year, month] = monthStr.split('-');
    const monthNames = ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'];
    return `${monthNames[parseInt(month) - 1]} ${year}`;
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-6xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="p-6 border-b border-gray-200 flex items-center justify-between bg-blue-50">
          <div>
            <h2 className="text-blue-600">পেমেন্ট ম্যানেজমেন্ট</h2>
            <p className="text-sm text-gray-600 mt-1">ভাড়া পেমেন্ট যোগ ও দেখুন</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="w-6 h-6 text-gray-600" />
          </button>
        </div>

        {/* Month Selector */}
        <div className="p-4 bg-gray-50 border-b border-gray-200">
          <div className="flex items-center gap-4">
            <label className="text-gray-700">মাস নির্বাচন করুন:</label>
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <span className="text-sm text-gray-600">
              (বিল মাস: {formatMonth(
                (() => {
                  const [year, month] = selectedMonth.split('-').map(Number);
                  let billingMonth = month - 1;
                  let billingYear = year;
                  if (billingMonth === 0) {
                    billingMonth = 12;
                    billingYear -= 1;
                  }
                  return `${billingYear}-${String(billingMonth).padStart(2, '0')}`;
                })()
              )})
            </span>
          </div>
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

          {!loading && paymentData.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-gray-700 border-b">ইউনিট</th>
                    <th className="px-4 py-3 text-right text-gray-700 border-b">মোট বিল</th>
                    <th className="px-4 py-3 text-right text-gray-700 border-b">পরিশোধিত</th>
                    <th className="px-4 py-3 text-right text-gray-700 border-b">বকেয়া</th>
                    <th className="px-4 py-3 text-center text-gray-700 border-b">অ্যাকশন</th>
                  </tr>
                </thead>
                <tbody>
                  {paymentData.map((row) => (
                    <tr key={row.unit.unit_id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 border-b text-gray-700 font-medium">
                        ইউনিট {row.unit.unit_number}
                      </td>
                      <td className="px-4 py-3 border-b text-right text-gray-700">
                        ৳{row.bill?.total_payable || 0}
                      </td>
                      <td className="px-4 py-3 border-b text-right text-green-600">
                        ৳{row.totalPaid}
                      </td>
                      <td className={`px-4 py-3 border-b text-right font-medium ${
                        row.balance > 0 ? 'text-red-600' : 'text-green-600'
                      }`}>
                        ৳{row.balance}
                      </td>
                      <td className="px-4 py-3 border-b text-center">
                        {editingUnitId === row.unit.unit_id ? (
                          <div className="flex items-center gap-2 justify-center">
                            <input
                              type="number"
                              value={paymentAmount}
                              onChange={(e) => setPaymentAmount(e.target.value)}
                              placeholder="পরিমাণ"
                              className="w-28 px-3 py-1 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                            />
                            <input
                              type="date"
                              value={paymentDate}
                              onChange={(e) => setPaymentDate(e.target.value)}
                              className="px-3 py-1 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                            />
                            <button
                              onClick={() => handleSavePayment(row.unit.unit_id)}
                              className="p-2 bg-green-600 text-white rounded hover:bg-green-700 transition-colors"
                            >
                              <Save className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => setEditingUnitId(null)}
                              className="p-2 bg-gray-300 text-gray-700 rounded hover:bg-gray-400 transition-colors"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => handleAddPayment(row.unit.unit_id, row.balance)}
                            className="px-4 py-1.5 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors text-sm"
                          >
                            পেমেন্ট যোগ করুন
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {!loading && paymentData.length === 0 && (
            <div className="text-center py-12 text-gray-500">
              <p>কোনো ডেটা পাওয়া যায়নি</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}