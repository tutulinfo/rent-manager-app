import { useState, useEffect } from 'react';
import { DollarSign, Save } from 'lucide-react';
import { projectId, publicAnonKey } from '../../../utils/supabase/info';

interface Unit {
  unit_id: string;
  unit_number: string;
  status: string;
}

interface MonthlyBill {
  month: string;
  unit_id: string;
  total_payable: number;
}

interface Payment {
  payment_id: string;
  month: string;
  unit_id: string;
  amount_paid: number;
  payment_date: string;
}

interface PaymentRow {
  unit_id: string;
  unit_number: string;
  total_due: number;
  paid_amount: number;
  new_payment: number;
}

export function PaymentsPage() {
  const [selectedMonth, setSelectedMonth] = useState('');
  const [paymentRows, setPaymentRows] = useState<PaymentRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    setSelectedMonth(`${year}-${month}`);
  }, []);

  useEffect(() => {
    if (selectedMonth) {
      loadData();
    }
  }, [selectedMonth]);

  const getPreviousMonth = (month: string): string => {
    const [year, monthNum] = month.split('-').map(Number);
    const date = new Date(year, monthNum - 1, 1);
    date.setMonth(date.getMonth() - 1);
    const prevYear = date.getFullYear();
    const prevMonth = String(date.getMonth() + 1).padStart(2, '0');
    return `${prevYear}-${prevMonth}`;
  };

  const loadData = async () => {
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const authToken = localStorage.getItem('access_token');
      const headers = {
        'Authorization': `Bearer ${authToken || publicAnonKey}`,
      };

      // Load units
      const unitsRes = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-ec69e160/units`,
        { headers }
      );
      const unitsData = await unitsRes.json();
      const allUnits = (unitsData.units || []).filter((u: Unit) => u.status === 'Occupied');

      // Load bills
      const billsRes = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-ec69e160/bills`,
        { headers }
      );
      const billsData = await billsRes.json();
      const allBills = billsData.bills || [];

      // Load payments
      const paymentsRes = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-ec69e160/payments`,
        { headers }
      );
      const paymentsData = await paymentsRes.json();
      const allPayments = paymentsData.payments || [];

      const previousMonth = getPreviousMonth(selectedMonth);

      // Create payment rows
      const rows: PaymentRow[] = allUnits.map((unit: Unit) => {
        // Current month bill
        const currentBill = allBills.find(
          (b: MonthlyBill) => b.unit_id === unit.unit_id && b.month === selectedMonth
        );

        // Previous month bill and payments
        const prevBill = allBills.find(
          (b: MonthlyBill) => b.unit_id === unit.unit_id && b.month === previousMonth
        );

        const prevPayments = allPayments.filter(
          (p: Payment) => p.unit_id === unit.unit_id && p.month === previousMonth
        );
        const prevPaidTotal = prevPayments.reduce((sum, p) => sum + p.amount_paid, 0);
        const previousDue = prevBill ? Math.round((prevBill.total_payable || 0) - prevPaidTotal) : 0;

        // Current month data
        const monthlyTotal = currentBill?.total_payable || 0;
        const totalDue = Math.round(monthlyTotal + previousDue);

        // Current month payments
        const currentPayments = allPayments.filter(
          (p: Payment) => p.unit_id === unit.unit_id && p.month === selectedMonth
        );
        const paidAmount = currentPayments.reduce((sum, p) => sum + p.amount_paid, 0);

        return {
          unit_id: unit.unit_id,
          unit_number: unit.unit_number,
          total_due: totalDue,
          paid_amount: Math.round(paidAmount),
          new_payment: 0,
        };
      }).sort((a, b) => parseInt(a.unit_number) - parseInt(b.unit_number));

      setPaymentRows(rows);
    } catch (err) {
      setError('তথ্য লোড করতে ব্যর্থ');
      console.error('Error loading payment data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handlePaymentChange = (unitId: string, amount: number) => {
    setPaymentRows(prev =>
      prev.map(row =>
        row.unit_id === unitId ? { ...row, new_payment: Math.round(amount) } : row
      )
    );
  };

  const handleSavePayments = async () => {
    const paymentsToSave = paymentRows.filter(row => row.new_payment > 0);

    if (paymentsToSave.length === 0) {
      setError('কোনো পেমেন্ট যোগ করা হয়নি');
      return;
    }

    setSaving(true);
    setError('');
    setSuccess('');

    try {
      const authToken = localStorage.getItem('access_token');
      const headers = {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authToken || publicAnonKey}`,
      };

      for (const row of paymentsToSave) {
        const paymentId = `payment-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        const paymentData = {
          payment_id: paymentId,
          month: selectedMonth,
          unit_id: row.unit_id,
          amount_paid: Math.round(row.new_payment),
          payment_date: new Date().toISOString().split('T')[0],
        };

        const res = await fetch(
          `https://${projectId}.supabase.co/functions/v1/make-server-ec69e160/payments`,
          {
            method: 'POST',
            headers,
            body: JSON.stringify(paymentData),
          }
        );

        if (!res.ok) {
          throw new Error(`ইউনিট ${row.unit_number} এর পেমেন্ট সংরক্ষণ করতে ব্যর্থ`);
        }
      }

      setSuccess('পেমেন্ট সফলভাবে সংরক্ষিত হয়েছে');
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'পেমেন্ট সংরক্ষণ করতে ব্যর্থ');
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="size-full overflow-auto bg-gray-50 p-4 md:p-6">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center gap-3 mb-4">
            <DollarSign className="w-8 h-8 text-blue-600" />
            <h1 className="text-blue-600">পেমেন্ট ও বকেয়া</h1>
          </div>

          {/* Month Selector */}
          <div className="max-w-md">
            <label className="block text-gray-700 mb-2">মাস নির্বাচন করুন</label>
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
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

        {success && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-4 text-green-700">
            {success}
          </div>
        )}

        {!loading && paymentRows.length > 0 && (
          <div className="bg-white rounded-lg shadow p-4 md:p-6">
            <h2 className="text-blue-600 mb-4">পেমেন্ট তালিকা</h2>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-gray-700 border-b">ইউনিট নম্বর</th>
                    <th className="px-4 py-3 text-right text-gray-700 border-b">মোট বকেয়া</th>
                    <th className="px-4 py-3 text-right text-gray-700 border-b">পরিশোধিত পরিমাণ</th>
                    <th className="px-4 py-3 text-right text-gray-700 border-b">নতুন পেমেন্ট (ইনপুট)</th>
                    <th className="px-4 py-3 text-right text-gray-700 border-b">পরিশোধের পরে বকেয়া</th>
                  </tr>
                </thead>
                <tbody>
                  {paymentRows.map(row => {
                    const dueAfterPayment = Math.max(0, row.total_due - row.paid_amount - row.new_payment);
                    return (
                      <tr key={row.unit_id} className="hover:bg-gray-50">
                        <td className="px-4 py-3 border-b text-gray-700">
                          ইউনিট {row.unit_number}
                        </td>
                        <td className="px-4 py-3 border-b text-right text-blue-600 font-medium">
                          ৳{row.total_due}
                        </td>
                        <td className="px-4 py-3 border-b text-right text-green-600">
                          ৳{row.paid_amount}
                        </td>
                        <td className="px-4 py-3 border-b">
                          <input
                            type="number"
                            value={row.new_payment || ''}
                            onChange={(e) =>
                              handlePaymentChange(row.unit_id, parseInt(e.target.value) || 0)
                            }
                            className="w-32 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-right"
                            min="0"
                            step="1"
                            placeholder="০"
                          />
                        </td>
                        <td className="px-4 py-3 border-b text-right text-orange-600 font-medium">
                          ৳{dueAfterPayment}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-end gap-3 mt-6">
              <button
                onClick={handleSavePayments}
                disabled={saving}
                className="flex items-center gap-2 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                {saving ? 'সংরক্ষণ হচ্ছে...' : 'পেমেন্ট সংরক্ষণ করুন'}
              </button>
            </div>
          </div>
        )}

        {!loading && paymentRows.length === 0 && (
          <div className="bg-white rounded-lg shadow p-6">
            <div className="text-center py-8 text-gray-500">
              {selectedMonth} মাসে কোনো ভাড়াটে ইউনিট নেই বা কোনো বিল তৈরি করা হয়নি
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
