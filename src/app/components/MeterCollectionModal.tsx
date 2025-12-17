import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { projectId, publicAnonKey } from '../../../utils/supabase/info';

interface UnitReading {
  unit_id: string;
  unit_number: string;
  previous_reading: number;
  current_reading: number;
  used_unit: number;
}

interface MeterCollectionModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function MeterCollectionModal({ isOpen, onClose }: MeterCollectionModalProps) {
  const [selectedMonth, setSelectedMonth] = useState('');
  const [unitReadings, setUnitReadings] = useState<UnitReading[]>([]);
  const [electricRate, setElectricRate] = useState(0);
  const [wasteRate, setWasteRate] = useState(0);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [allReadingsSaved, setAllReadingsSaved] = useState(false);

  // Generate default month (current month)
  useEffect(() => {
    if (isOpen && !selectedMonth) {
      const now = new Date();
      const year = now.getFullYear();
      const month = String(now.getMonth() + 1).padStart(2, '0');
      setSelectedMonth(`${year}-${month}`);
    }
  }, [isOpen]);

  // Load data when month changes
  useEffect(() => {
    if (selectedMonth && isOpen) {
      loadDataForMonth(selectedMonth);
    }
  }, [selectedMonth, isOpen]);

  const loadDataForMonth = async (month: string) => {
    setLoading(true);
    setError('');
    setSuccessMessage('');

    try {
      const authToken = localStorage.getItem('access_token');
      const headers = {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authToken || publicAnonKey}`,
      };

      // Fetch all units
      const unitsRes = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-ec69e160/units`,
        { headers }
      );
      if (!unitsRes.ok) throw new Error('ইউনিট তথ্য লোড করতে ব্যর্থ');
      const unitsData = await unitsRes.json();
      const units = unitsData.units || [];

      // Calculate previous month
      const [year, monthNum] = month.split('-').map(Number);
      let prevMonth = monthNum - 1;
      let prevYear = year;
      if (prevMonth === 0) {
        prevMonth = 12;
        prevYear -= 1;
      }
      const previousMonth = `${prevYear}-${String(prevMonth).padStart(2, '0')}`;

      // Fetch existing readings for selected month
      const currentReadingsRes = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-ec69e160/electric-readings?month=${month}`,
        { headers }
      );
      const currentReadingsData = currentReadingsRes.ok ? await currentReadingsRes.json() : { readings: [] };
      const currentReadings = currentReadingsData.readings || [];

      // Fetch previous month's readings
      const prevReadingsRes = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-ec69e160/electric-readings?month=${previousMonth}`,
        { headers }
      );
      const prevReadingsData = prevReadingsRes.ok ? await prevReadingsRes.json() : { readings: [] };
      const prevReadings = prevReadingsData.readings || [];

      // Build unit readings array
      const readings: UnitReading[] = units.map((unit: any) => {
        const currentReading = currentReadings.find((r: any) => r.unit_id === unit.unit_id);
        const prevReading = prevReadings.find((r: any) => r.unit_id === unit.unit_id);
        
        const previous = currentReading?.previous_reading ?? (prevReading?.current_reading || 0);
        const current = currentReading?.current_reading || 0;
        
        return {
          unit_id: unit.unit_id,
          unit_number: unit.unit_number,
          previous_reading: previous,
          current_reading: current,
          used_unit: current > 0 ? current - previous : 0,
        };
      });

      setUnitReadings(readings);

      // Fetch monthly rates
      const ratesRes = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-ec69e160/monthly-rates/latest/${month}`,
        { headers }
      );
      if (ratesRes.ok) {
        const ratesData = await ratesRes.json();
        const rate = ratesData.rate;
        if (rate) {
          setElectricRate(rate.electric_unit_rate_bdt || 9);
          setWasteRate(rate.waste_management_rate_per_unit || 80);
        } else {
          setElectricRate(9);
          setWasteRate(80);
        }
      } else {
        setElectricRate(9);
        setWasteRate(80);
      }

    } catch (err) {
      setError(err instanceof Error ? err.message : 'তথ্য লোড করতে ত্রুটি');
      console.error('Error loading data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleUnitReadingChange = (unitId: string, value: string) => {
    const numValue = parseFloat(value) || 0;
    setUnitReadings(prev =>
      prev.map(u =>
        u.unit_id === unitId
          ? {
              ...u,
              current_reading: numValue,
              used_unit: numValue > u.previous_reading ? numValue - u.previous_reading : 0,
            }
          : u
      )
    );
  };

  const handleSaveDraft = async () => {
    if (!selectedMonth) {
      setError('মাস নির্বাচন করুন');
      return;
    }

    setSaving(true);
    setError('');
    setSuccessMessage('');

    try {
      const authToken = localStorage.getItem('access_token');
      const headers = {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authToken || publicAnonKey}`,
      };

      // Save electric readings for each unit
      for (const unit of unitReadings) {
        if (unit.current_reading > 0) {
          const readingData = {
            month: selectedMonth,
            unit_id: unit.unit_id,
            previous_reading: unit.previous_reading,
            current_reading: unit.current_reading,
          };

          // Check if reading exists
          const existingRes = await fetch(
            `https://${projectId}.supabase.co/functions/v1/make-server-ec69e160/electric-readings?month=${selectedMonth}`,
            { headers }
          );
          const existingData = await existingRes.json();
          const exists = existingData.readings?.some((r: any) => r.unit_id === unit.unit_id);

          const method = exists ? 'PUT' : 'POST';
          const url = exists
            ? `https://${projectId}.supabase.co/functions/v1/make-server-ec69e160/electric-readings/${selectedMonth}/${unit.unit_id}`
            : `https://${projectId}.supabase.co/functions/v1/make-server-ec69e160/electric-readings`;

          await fetch(url, {
            method,
            headers,
            body: JSON.stringify(readingData),
          });
        }
      }

      // Save monthly rates if provided
      if (electricRate > 0 || wasteRate > 0) {
        const rateData = {
          month: selectedMonth,
          electric_unit_rate_bdt: electricRate,
          waste_management_rate_per_unit: wasteRate,
        };

        // Check if rate exists
        const ratesRes = await fetch(
          `https://${projectId}.supabase.co/functions/v1/make-server-ec69e160/monthly-rates`,
          { headers }
        );
        const ratesData = await ratesRes.json();
        const rateExists = ratesData.rates?.some((r: any) => r.month === selectedMonth);

        const method = rateExists ? 'PUT' : 'POST';
        const url = rateExists
          ? `https://${projectId}.supabase.co/functions/v1/make-server-ec69e160/monthly-rates/${selectedMonth}`
          : `https://${projectId}.supabase.co/functions/v1/make-server-ec69e160/monthly-rates`;

        await fetch(url, {
          method,
          headers,
          body: JSON.stringify(rateData),
        });
      }

      setSuccessMessage('তথ্য সংরক্ষিত হয়েছে (ড্রাফট)');
      setAllReadingsSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'সংরক্ষণ করতে ত্রুটি');
      console.error('Error saving draft:', err);
    } finally {
      setSaving(false);
    }
  };

  const handleGenerateBills = async () => {
    if (!selectedMonth) {
      setError('মাস নির্বাচন করুন');
      return;
    }

    // Validate that all required data is present
    if (electricRate === 0 || wasteRate === 0) {
      setError('বিদ্যুৎ ইউনিট রেট এবং বর্জ্য ব্যবস্থাপনা রেট প্রদান করুন');
      return;
    }

    const hasReadings = unitReadings.some(u => u.current_reading > 0);
    if (!hasReadings) {
      setError('অন্তত একটি ইউনিটের রিডিং প্রদান করুন');
      return;
    }

    setSaving(true);
    setError('');
    setSuccessMessage('');

    try {
      // First save all data as draft
      await handleSaveDraft();

      // Then generate bills
      const authToken = localStorage.getItem('access_token');
      const headers = {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authToken || publicAnonKey}`,
      };

      const billRes = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-ec69e160/bills/generate`,
        {
          method: 'POST',
          headers,
          body: JSON.stringify({ month: selectedMonth }),
        }
      );

      if (!billRes.ok) {
        const errorData = await billRes.json();
        throw new Error(errorData.error || 'বিল তৈরি করতে ব্যর্থ');
      }

      const billData = await billRes.json();
      setSuccessMessage(`সফলভাবে ${billData.count} টি বিল তৈরি হয়েছে`);

      // Reload data to show updated values
      setTimeout(() => {
        loadDataForMonth(selectedMonth);
      }, 1000);

    } catch (err) {
      setError(err instanceof Error ? err.message : 'বিল তৈরি করতে ত্রুটি');
      console.error('Error generating bills:', err);
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b">
          <h2 className="text-blue-600">মাসিক মিটার সংগ্রহ</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {/* Month Selector */}
          <div className="mb-6">
            <label className="block text-gray-700 mb-2">
              মাস নির্বাচন করুন <span className="text-red-500">*</span>
            </label>
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {loading && (
            <div className="text-center py-8 text-gray-500">
              তথ্য লোড হচ্ছে...
            </div>
          )}

          {!loading && (
            <>
              {/* Unit Rate and Waste Bill AT TOP */}
              <div className="mb-6">
                <h3 className="text-gray-700 mb-3">ইউনিট রেট এবং বর্জ্য বিল</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-green-50 rounded-lg">
                  <div>
                    <label className="block text-gray-700 mb-2">
                      বিদ্যুৎ ইউনিট রেট (টাকা) <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      value={electricRate || ''}
                      onChange={(e) => setElectricRate(parseFloat(e.target.value) || 0)}
                      className="w-full px-4 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="0.00"
                      min="0"
                      step="0.01"
                    />
                  </div>
                  <div>
                    <label className="block text-gray-700 mb-2">
                      বর্জ্য ব্যবস্থাপনা রেট (টাকা) <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      value={wasteRate || ''}
                      onChange={(e) => setWasteRate(parseFloat(e.target.value) || 0)}
                      className="w-full px-4 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="0.00"
                      min="0"
                      step="0.01"
                    />
                  </div>
                </div>
              </div>

              {/* Unit Meter Reading Section BELOW */}
              <div className="mb-6">
                <h3 className="text-gray-700 mb-3">ইউনিট মিটার রিডিং</h3>
                <div className="border rounded-lg overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-4 py-3 text-left text-gray-700 border-b">ইউনিট নং</th>
                          <th className="px-4 py-3 text-left text-gray-700 border-b">পূর্ববর্তী রিডিং</th>
                          <th className="px-4 py-3 text-left text-gray-700 border-b">বর্তমান রিডিং</th>
                          <th className="px-4 py-3 text-left text-gray-700 border-b">ব্যবহৃত ইউনিট</th>
                        </tr>
                      </thead>
                      <tbody>
                        {unitReadings.map((unit) => (
                          <tr key={unit.unit_id} className="hover:bg-gray-50">
                            <td className="px-4 py-3 border-b text-gray-700">{unit.unit_number}</td>
                            <td className="px-4 py-3 border-b text-gray-600">{unit.previous_reading}</td>
                            <td className="px-4 py-3 border-b">
                              <input
                                type="number"
                                value={unit.current_reading || ''}
                                onChange={(e) => handleUnitReadingChange(unit.unit_id, e.target.value)}
                                className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                                placeholder="0"
                                min="0"
                                step="0.01"
                              />
                            </td>
                            <td className="px-4 py-3 border-b text-gray-700">{unit.used_unit.toFixed(2)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              {/* Messages */}
              {error && (
                <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
                  {error}
                </div>
              )}

              {successMessage && (
                <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-lg text-green-700">
                  {successMessage}
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 p-6 border-t bg-gray-50">
          <button
            onClick={onClose}
            className="px-6 py-2 border border-gray-300 rounded-lg hover:bg-gray-100 transition-colors"
            disabled={saving}
          >
            বন্ধ করুন
          </button>
          {/* Save Reading Button - Always visible */}
          <button
            onClick={handleSaveDraft}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
            disabled={saving || loading || !selectedMonth}
          >
            {saving ? 'সংরক্ষণ হচ্ছে...' : 'রিডিং সংরক্ষণ করুন'}
          </button>
          {/* Generate Bill Button - Only visible after all readings saved */}
          {allReadingsSaved && (
            <button
              onClick={handleGenerateBills}
              className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50"
              disabled={saving || loading || !selectedMonth}
            >
              {saving ? 'প্রক্রিয়া চলছে...' : 'বিল তৈরি করুন'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}