import { useState, useEffect } from 'react';
import { Printer, FileText } from 'lucide-react';
import { projectId, publicAnonKey } from '../../../utils/supabase/info';

interface Unit {
  unit_id: string;
  unit_number: string;
  status: 'Occupied' | 'Empty';
}

interface Renter {
  renter_id: string;
  full_name: string;
  mobile: string;
}

interface Assignment {
  assignment_id: string;
  unit_id: string;
  renter_id: string;
  monthly_rent: number;
  is_active: boolean;
}

interface Bill {
  month: string;
  unit_id: string;
  rent_amount: number;
  electric_bill: number;
  water_bill: number;
  waste_bill: number;
  previous_due: number;
  total_payable: number;
}

interface Payment {
  month: string;
  unit_id: string;
  amount_paid: number;
}

interface ReceiptData {
  unitNumber: string;
  renterName: string;
  renterMobile: string;
  month: string;
  rentAmount: number;
  electricBill: number;
  waterBill: number;
  wasteBill: number;
  previousDue: number;
  totalPayable: number;
  paid: number;
  due: number;
}

export function ReportsPage() {
  const [selectedMonth, setSelectedMonth] = useState('');
  const [receipts, setReceipts] = useState<ReceiptData[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    // Set default month to current month
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    setSelectedMonth(`${year}-${month}`);
  }, []);

  useEffect(() => {
    if (selectedMonth) {
      loadReceiptData();
    }
  }, [selectedMonth]);

  const loadReceiptData = async () => {
    setLoading(true);
    setError('');

    try {
      const authToken = localStorage.getItem('access_token');
      const headers = {
        'Authorization': `Bearer ${authToken || publicAnonKey}`,
      };

      // Load all data
      const [unitsRes, rentersRes, assignmentsRes, billsRes, paymentsRes] = await Promise.all([
        fetch(`https://${projectId}.supabase.co/functions/v1/make-server-ec69e160/units`, { headers }),
        fetch(`https://${projectId}.supabase.co/functions/v1/make-server-ec69e160/renters`, { headers }),
        fetch(`https://${projectId}.supabase.co/functions/v1/make-server-ec69e160/assignments`, { headers }),
        fetch(`https://${projectId}.supabase.co/functions/v1/make-server-ec69e160/bills`, { headers }),
        fetch(`https://${projectId}.supabase.co/functions/v1/make-server-ec69e160/payments`, { headers }),
      ]);

      const units: Unit[] = (await unitsRes.json()).units || [];
      const renters: Renter[] = (await rentersRes.json()).renters || [];
      const assignments: Assignment[] = (await assignmentsRes.json()).assignments || [];
      const bills: Bill[] = (await billsRes.json()).bills || [];
      const payments: Payment[] = (await paymentsRes.json()).payments || [];

      // Generate receipts for occupied units only
      const receiptData: ReceiptData[] = units
        .filter(unit => unit.status === 'Occupied')
        .map(unit => {
          const assignment = assignments.find(
            a => a.unit_id === unit.unit_id && a.is_active
          );
          
          if (!assignment) return null;

          const renter = renters.find(r => r.renter_id === assignment.renter_id);
          const bill = bills.find(b => b.unit_id === unit.unit_id && b.month === selectedMonth);
          const unitPayments = payments.filter(
            p => p.unit_id === unit.unit_id && p.month === selectedMonth
          );
          const totalPaid = unitPayments.reduce((sum, p) => sum + p.amount_paid, 0);

          if (!bill) return null;

          return {
            unitNumber: unit.unit_number,
            renterName: renter?.full_name || 'N/A',
            renterMobile: renter?.mobile || 'N/A',
            month: selectedMonth,
            rentAmount: bill.rent_amount,
            electricBill: bill.electric_bill,
            waterBill: bill.water_bill,
            wasteBill: bill.waste_bill,
            previousDue: bill.previous_due,
            totalPayable: bill.total_payable,
            paid: totalPaid,
            due: bill.total_payable - totalPaid,
          };
        })
        .filter((receipt): receipt is ReceiptData => receipt !== null)
        .sort((a, b) => parseInt(a.unitNumber) - parseInt(b.unitNumber));

      setReceipts(receiptData);
    } catch (err) {
      setError('তথ্য লোড করতে ব্যর্থ');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  // Helper function to get the billing month note in Bangla
  const getBillingMonthNote = (selectedMonth: string): string => {
    const [year, month] = selectedMonth.split('-');
    const monthNum = parseInt(month);
    
    // Calculate the previous month (billing month)
    let billingMonth = monthNum - 1;
    let billingYear = parseInt(year);
    if (billingMonth === 0) {
      billingMonth = 12;
      billingYear -= 1;
    }
    
    const monthNames = ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'];
    return `এই রশিদ ${monthNames[billingMonth - 1]} ${billingYear} এর ভাড়া ও হিসাব`;
  };

  return (
    <div className="size-full overflow-auto bg-gray-50">
      {/* Screen View - Header */}
      <div className="print:hidden p-4 md:p-6">
        <div className="max-w-6xl mx-auto space-y-6">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <FileText className="w-8 h-8 text-purple-600" />
                <h1 className="text-blue-600">মাসিক রিপোর্ট ও প্রিন্ট</h1>
              </div>
              <button
                onClick={handlePrint}
                disabled={receipts.length === 0}
                className="flex items-center gap-2 px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors disabled:opacity-50"
              >
                <Printer className="w-4 h-4" />
                প্রিন্ট করুন
              </button>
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

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700">
              {error}
            </div>
          )}

          {loading && (
            <div className="text-center py-8 text-gray-500">তথ্য লোড হচ্ছে...</div>
          )}

          {!loading && receipts.length === 0 && (
            <div className="bg-white rounded-lg shadow p-6">
              <div className="text-center py-8 text-gray-500">
                {selectedMonth} মাসে কোনো রশিদ তৈরি করা যায়নি
              </div>
            </div>
          )}

          {!loading && receipts.length > 0 && (
            <div className="bg-white rounded-lg shadow p-6">
              <p className="text-gray-700">
                <strong>{receipts.length}</strong> টি রশিদ প্রস্তুত। প্রিন্ট বাটনে ক্লিক করুন।
              </p>
              <p className="text-sm text-gray-500 mt-2">
                প্রতি পৃষ্ঠায় ৬টি রশিদ প্রিন্ট হবে (A4 সাইজ)
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Print View - Receipts */}
      <div className="hidden print:block">
        <style>{`
          @media print {
            @page {
              size: A4;
              margin: 10mm;
            }
            body {
              print-color-adjust: exact;
              -webkit-print-color-adjust: exact;
            }
          }
        `}</style>

        <div className="grid grid-cols-2 gap-4 p-4">
          {receipts.map((receipt, index) => (
            <div
              key={index}
              className={`border-2 border-gray-800 p-4 ${
                (index + 1) % 6 === 0 && index !== receipts.length - 1 ? 'break-after-page' : ''
              }`}
              style={{ height: '380px', fontSize: '11px' }}
            >
              {/* Header */}
              <div className="text-center border-b-2 border-gray-800 pb-2 mb-3">
                <h2 className="font-bold text-base">ভাড়া রশিদ</h2>
                <p className="text-xs">মাস: {receipt.month}</p>
                <p className="text-xs text-blue-700 font-medium mt-1">{getBillingMonthNote(receipt.month)}</p>
              </div>

              {/* Renter Info */}
              <div className="mb-3 space-y-1">
                <div className="flex justify-between">
                  <span className="font-semibold">ইউনিট নং:</span>
                  <span>{receipt.unitNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-semibold">ভাড়াটিয়া:</span>
                  <span>{receipt.renterName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-semibold">মোবাইল:</span>
                  <span>{receipt.renterMobile}</span>
                </div>
              </div>

              {/* Bill Details */}
              <div className="border-t border-gray-600 pt-2 mb-2 space-y-1">
                <div className="flex justify-between">
                  <span>বাড়ি ভাড়া:</span>
                  <span>৳{receipt.rentAmount.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span>বিদ্যুৎ বিল:</span>
                  <span>৳{receipt.electricBill.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span>বর্জ্য বিল:</span>
                  <span>৳{receipt.wasteBill.toFixed(2)}</span>
                </div>
                {receipt.previousDue > 0 && (
                  <div className="flex justify-between text-red-600">
                    <span>পূর্ব বকেয়া:</span>
                    <span>৳{receipt.previousDue.toFixed(2)}</span>
                  </div>
                )}
              </div>

              {/* Total */}
              <div className="border-t-2 border-gray-800 pt-2 mb-2">
                <div className="flex justify-between font-bold text-sm">
                  <span>মোট পরিশোধযোগ্য:</span>
                  <span>৳{receipt.totalPayable.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-green-700">
                  <span>পরিশোধিত:</span>
                  <span>৳{receipt.paid.toFixed(2)}</span>
                </div>
                {receipt.due > 0 && (
                  <div className="flex justify-between text-red-600 font-semibold">
                    <span>বকেয়া:</span>
                    <span>৳{receipt.due.toFixed(2)}</span>
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="border-t border-gray-600 pt-2 mt-auto text-xs">
                <p className="text-center">
                  সময়মত ভাড়া পরিশোধ করার জন্য ধন্যবাদ
                </p>
                <div className="flex justify-between mt-2">
                  <span>তারিখ: {new Date().toLocaleDateString('bn-BD')}</span>
                  <span>স্বাক্ষর: _______</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}