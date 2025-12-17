import { useState, useEffect } from 'react';
import { ArrowLeft, FileText } from 'lucide-react';
import { projectId, publicAnonKey } from '../../../utils/supabase/info';

interface Unit {
  unit_id: string;
  unit_number: string;
  status: string;
}

interface MonthlyBill {
  month: string;
  unit_id: string;
  room_rent: number;
  electric_bill: number;
  water_bill: number;
  waste_bill: number;
  total_bill_amount: number;
  previous_due: number;
  total_payable: number;
}

interface ElectricReading {
  month: string;
  unit_id: string;
  used_unit: number;
  collection_date: string;
}

interface WaterReading {
  month: string;
  total_used_unit: number;
  collection_date: string;
}

interface Payment {
  payment_id: string;
  month: string;
  unit_id: string;
  amount_paid: number;
  payment_date: string;
}

interface UnitRow {
  unit_id: string;
  unit_number: string;
  readingDate: string;
  totalUnits: number;
  electricBill: number;
  wasteBill: number;
  roomRent: number;
  monthlyTotal: number;
  previousDue: number;
  totalPayable: number;
  paidAmount: number;
}

interface UnitDetailsPageProps {
  onBack: () => void;
}

export function UnitDetailsPage({ onBack }: UnitDetailsPageProps) {
  const [selectedMonth, setSelectedMonth] = useState('');
  const [unitRows, setUnitRows] = useState<UnitRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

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

      // Load electric readings
      const electricRes = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-ec69e160/electric-readings?month=${selectedMonth}`,
        { headers }
      );
      const electricData = await electricRes.json();
      const electricReadings = electricData.readings || [];

      // Load water readings
      const waterRes = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-ec69e160/water-readings`,
        { headers }
      );
      const waterData = await waterRes.json();
      const allWaterReadings = waterData.readings || [];
      const waterReading = allWaterReadings.find((r: WaterReading) => r.month === selectedMonth);
      const totalWaterUnits = waterReading?.total_used_unit || 0;
      const occupiedUnitsCount = allUnits.length || 1;
      const waterSharePerUnit = Math.round(totalWaterUnits / occupiedUnitsCount);
      const waterCollectionDate = waterReading?.collection_date || '';

      const previousMonth = getPreviousMonth(selectedMonth);

      // Create unit rows
      const rows: UnitRow[] = allUnits.map((unit: Unit) => {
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

        // Current month electric reading
        const electricReading = electricReadings.find((r: ElectricReading) => r.unit_id === unit.unit_id);
        const electricUsed = electricReading?.used_unit || 0;
        const collectionDate = electricReading?.collection_date || waterCollectionDate;

        // Current month data
        const electricBill = currentBill?.electric_bill || 0;
        const wasteBill = currentBill?.waste_bill || 0;
        const roomRent = currentBill?.room_rent || 0;
        const monthlyTotal = currentBill?.total_bill_amount || 0;
        const totalPayable = Math.round(monthlyTotal + previousDue);

        // Current month payments
        const currentPayments = allPayments.filter(
          (p: Payment) => p.unit_id === unit.unit_id && p.month === selectedMonth
        );
        const paidAmount = currentPayments.reduce((sum, p) => sum + p.amount_paid, 0);

        return {
          unit_id: unit.unit_id,
          unit_number: unit.unit_number,
          readingDate: collectionDate || '',
          totalUnits: Math.round(electricUsed) + waterSharePerUnit,
          electricBill: Math.round(electricBill),
          wasteBill: Math.round(wasteBill),
          roomRent: Math.round(roomRent),
          monthlyTotal: Math.round(monthlyTotal),
          previousDue: previousDue,
          totalPayable: totalPayable,
          paidAmount: Math.round(paidAmount),
        };
      }).sort((a, b) => parseInt(a.unit_number) - parseInt(b.unit_number));

      setUnitRows(rows);
    } catch (err) {
      setError('তথ্য লোড করতে ব্যর্থ');
      console.error('Error loading unit details:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="size-full overflow-auto bg-gray-50 p-4 md:p-6">
      <div className="max-w-[1400px] mx-auto space-y-6">
        {/* Header */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center gap-4 mb-4">
            <button
              onClick={onBack}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <ArrowLeft className="w-6 h-6 text-gray-600" />
            </button>
            <div className="flex items-center gap-3">
              <FileText className="w-8 h-8 text-blue-600" />
              <h1 className="text-blue-600">ইউনিট বিস্তারিত</h1>
            </div>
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

        {!loading && unitRows.length > 0 && (
          <div className="bg-white rounded-lg shadow p-4 md:p-6">
            <h2 className="text-blue-600 mb-4">ইউনিট অনুযায়ী তথ্য</h2>
            <div className="overflow-x-auto -mx-4 md:mx-0">
              <div className="inline-block min-w-full align-middle">
                <div className="overflow-hidden">
                  <table className="min-w-full text-sm">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-2 md:px-4 py-3 text-left text-gray-700 border-b whitespace-nowrap">ইউনিট নম্বর</th>
                        <th className="px-2 md:px-4 py-3 text-left text-gray-700 border-b whitespace-nowrap">তারিখ</th>
                        <th className="px-2 py-3 text-right text-gray-700 border-b whitespace-nowrap">ইউনিট ব্যবহার</th>
                        <th className="px-2 md:px-4 py-3 text-right text-gray-700 border-b whitespace-nowrap">মোট বিদ্যুৎ বিল</th>
                        <th className="px-2 md:px-4 py-3 text-right text-gray-700 border-b whitespace-nowrap">বর্জ্য বিল</th>
                        <th className="px-2 md:px-4 py-3 text-right text-gray-700 border-b whitespace-nowrap">রুম ভাড়া</th>
                        <th className="px-2 md:px-4 py-3 text-right text-gray-700 border-b whitespace-nowrap">মাসিক মোট বিল</th>
                        <th className="px-2 md:px-4 py-3 text-right text-gray-700 border-b whitespace-nowrap">পূর্বের বকেয়া</th>
                        <th className="px-2 md:px-4 py-3 text-right text-gray-700 border-b whitespace-nowrap">মোট পরিশোধযোগ্য</th>
                        <th className="px-2 md:px-4 py-3 text-right text-gray-700 border-b whitespace-nowrap">পরিশোধিত</th>
                      </tr>
                    </thead>
                    <tbody>
                      {unitRows.map(row => {
                        return (
                          <tr key={row.unit_id} className="hover:bg-gray-50">
                            <td className="px-2 md:px-4 py-3 border-b text-gray-700 whitespace-nowrap">
                              ইউনিট {row.unit_number}
                            </td>
                            <td className="px-2 md:px-4 py-3 border-b text-gray-700 whitespace-nowrap text-sm">
                              {row.readingDate ? new Date(row.readingDate).toLocaleDateString('bn-BD') : '-'}
                            </td>
                            <td className="px-2 py-3 border-b text-right text-gray-700">
                              {row.totalUnits}
                            </td>
                            <td className="px-2 md:px-4 py-3 border-b text-right text-gray-700">
                              ৳{row.electricBill}
                            </td>
                            <td className="px-2 md:px-4 py-3 border-b text-right text-gray-700">
                              ৳{row.wasteBill}
                            </td>
                            <td className="px-2 md:px-4 py-3 border-b text-right text-gray-700">
                              ৳{row.roomRent}
                            </td>
                            <td className="px-2 md:px-4 py-3 border-b text-right text-gray-700 font-medium">
                              ৳{row.monthlyTotal}
                            </td>
                            <td className="px-2 md:px-4 py-3 border-b text-right text-orange-600 font-medium">
                              ৳{row.previousDue}
                            </td>
                            <td className="px-2 md:px-4 py-3 border-b text-right text-blue-600 font-medium">
                              ৳{row.totalPayable}
                            </td>
                            <td className="px-2 md:px-4 py-3 border-b text-right text-green-600 font-medium">
                              ৳{row.paidAmount}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}

        {!loading && unitRows.length === 0 && (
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