import React, { useState } from 'react';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Alert, AlertDescription } from './ui/alert';
import { Loader2, Upload, CheckCircle2, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import { apiCall } from '../../utils/api';

interface UploadResult {
  success: boolean;
  message: string;
  successCount?: number;
  errorCount?: number;
  errors?: string[];
}

export function HistoricalDataUpload() {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState<UploadResult | null>(null);

  const uploadHistoricalData = async () => {
    setIsUploading(true);
    setUploadResult(null);

    try {
      // Prepare historical data for October 2025 (collected Nov 01, 2025)
      const octoberRecords = [
        // Unit 01 - Empty
        { month: '2025-10', unit_id: 'unit-1', current_reading: 3840, previous_reading: 3840, used_unit: 0, water_units: 0, electric_bill: 0, waste_bill: 0, room_rent: 0, previous_due: 0, total_payable: 0, paid_amount: 0, collection_date: '2025-11-01' },
        // Unit 02
        { month: '2025-10', unit_id: 'unit-2', current_reading: 10466, previous_reading: 10466 - 43, used_unit: 43, water_units: 8, electric_bill: 468, waste_bill: 80, room_rent: 2800, previous_due: 0, total_payable: 3348, paid_amount: 3348, collection_date: '2025-11-01' },
        // Unit 03
        { month: '2025-10', unit_id: 'unit-3', current_reading: 7191, previous_reading: 7191 - 17, used_unit: 17, water_units: 12, electric_bill: 261, waste_bill: 80, room_rent: 2600, previous_due: 0, total_payable: 2941, paid_amount: 2941, collection_date: '2025-11-01' },
        // Unit 04
        { month: '2025-10', unit_id: 'unit-4', current_reading: 4251, previous_reading: 4251 - 22, used_unit: 22, water_units: 8, electric_bill: 270, waste_bill: 80, room_rent: 2800, previous_due: 0, total_payable: 2261, paid_amount: 2261, collection_date: '2025-11-01' },
        // Unit 05
        { month: '2025-10', unit_id: 'unit-5', current_reading: 10211, previous_reading: 10211 - 133, used_unit: 133, water_units: 12, electric_bill: 1305, waste_bill: 80, room_rent: 4500, previous_due: 15055, total_payable: 20940, paid_amount: 6000, collection_date: '2025-11-01' },
        // Unit 06
        { month: '2025-10', unit_id: 'unit-6', current_reading: 9583, previous_reading: 9583 - 40, used_unit: 40, water_units: 10, electric_bill: 450, waste_bill: 80, room_rent: 4200, previous_due: 0, total_payable: 4730, paid_amount: 4730, collection_date: '2025-11-01' },
        // Unit 07
        { month: '2025-10', unit_id: 'unit-7', current_reading: 7385, previous_reading: 7385 - 85, used_unit: 85, water_units: 10, electric_bill: 855, waste_bill: 80, room_rent: 4000, previous_due: 0, total_payable: 4935, paid_amount: 4000, collection_date: '2025-11-01' },
        // Unit 08
        { month: '2025-10', unit_id: 'unit-8', current_reading: 10679, previous_reading: 10679 - 109, used_unit: 109, water_units: 10, electric_bill: 1071, waste_bill: 80, room_rent: 4000, previous_due: 0, total_payable: 5151, paid_amount: 5151, collection_date: '2025-11-01' },
        // Unit 09
        { month: '2025-10', unit_id: 'unit-9', current_reading: 8739, previous_reading: 8739 - 102, used_unit: 102, water_units: 10, electric_bill: 1008, waste_bill: 80, room_rent: 4000, previous_due: 260, total_payable: 5348, paid_amount: 5348, collection_date: '2025-11-01' },
        // Unit 10
        { month: '2025-10', unit_id: 'unit-10', current_reading: 9117, previous_reading: 9117 - 34, used_unit: 34, water_units: 10, electric_bill: 396, waste_bill: 80, room_rent: 4000, previous_due: 6762, total_payable: 11238, paid_amount: 0, collection_date: '2025-11-01' },
        // Unit 11
        { month: '2025-10', unit_id: 'unit-11', current_reading: 10153, previous_reading: 10153 - 85, used_unit: 85, water_units: 12, electric_bill: 873, waste_bill: 80, room_rent: 4500, previous_due: 0, total_payable: 5453, paid_amount: 5453, collection_date: '2025-11-01' },
        // Unit 12
        { month: '2025-10', unit_id: 'unit-12', current_reading: 6006, previous_reading: 6006 - 39, used_unit: 39, water_units: 8, electric_bill: 423, waste_bill: 80, room_rent: 4000, previous_due: 0, total_payable: 4503, paid_amount: 4503, collection_date: '2025-11-01' },
        // Unit 13
        { month: '2025-10', unit_id: 'unit-13', current_reading: 6881, previous_reading: 6881 - 53, used_unit: 53, water_units: 10, electric_bill: 567, waste_bill: 80, room_rent: 4000, previous_due: 18528, total_payable: 23175, paid_amount: 6000, collection_date: '2025-11-01' },
        // Unit 14
        { month: '2025-10', unit_id: 'unit-14', current_reading: 9996, previous_reading: 9996 - 98, used_unit: 98, water_units: 12, electric_bill: 990, waste_bill: 80, room_rent: 4500, previous_due: 26680, total_payable: 32250, paid_amount: 0, collection_date: '2025-11-01' },
        // Unit 15
        { month: '2025-10', unit_id: 'unit-15', current_reading: 10636, previous_reading: 10636 - 158, used_unit: 158, water_units: 15, electric_bill: 1557, waste_bill: 80, room_rent: 6000, previous_due: 11022, total_payable: 18659, paid_amount: 7000, collection_date: '2025-11-01' },
        // Unit 16
        { month: '2025-10', unit_id: 'unit-16', current_reading: 20509, previous_reading: 20509 - 85, used_unit: 85, water_units: 8, electric_bill: 837, waste_bill: 80, room_rent: 3800, previous_due: 0, total_payable: 4717, paid_amount: 4717, collection_date: '2025-11-01' },
        // Unit 17
        { month: '2025-10', unit_id: 'unit-17', current_reading: 13539, previous_reading: 13539 - 25, used_unit: 25, water_units: 8, electric_bill: 297, waste_bill: 80, room_rent: 4000, previous_due: 3769, total_payable: 8146, paid_amount: 4500, collection_date: '2025-11-01' },
      ];

      // Prepare historical data for November 2025 (collected Dec 01, 2025)
      const novemberRecords = [
        // Unit 01 - Empty
        { month: '2025-11', unit_id: 'unit-1', current_reading: 3844, previous_reading: 3840, used_unit: 0, water_units: 0, electric_bill: 0, waste_bill: 0, room_rent: 0, previous_due: 0, total_payable: 0, paid_amount: 0, collection_date: '2025-12-01' },
        // Unit 02
        { month: '2025-11', unit_id: 'unit-2', current_reading: 10489, previous_reading: 10466, used_unit: 23, water_units: 9, electric_bill: 288, waste_bill: 80, room_rent: 2800, previous_due: 0, total_payable: 3168, paid_amount: 3168, collection_date: '2025-12-01' },
        // Unit 03
        { month: '2025-11', unit_id: 'unit-3', current_reading: 7192, previous_reading: 7191, used_unit: 5, water_units: 9, electric_bill: 126, waste_bill: 80, room_rent: 2600, previous_due: 0, total_payable: 2800, paid_amount: 2800, collection_date: '2025-12-01' },
        // Unit 04
        { month: '2025-11', unit_id: 'unit-4', current_reading: 4255, previous_reading: 4251, used_unit: 5, water_units: 9, electric_bill: 126, waste_bill: 80, room_rent: 2800, previous_due: 0, total_payable: 3006, paid_amount: 3006, collection_date: '2025-12-01' },
        // Unit 05
        { month: '2025-11', unit_id: 'unit-5', current_reading: 10247, previous_reading: 10211, used_unit: 36, water_units: 10, electric_bill: 414, waste_bill: 80, room_rent: 4500, previous_due: 14941, total_payable: 19934, paid_amount: 10000, collection_date: '2025-12-01' },
        // Unit 06 - Not yet calculated (incomplete data)
        { month: '2025-11', unit_id: 'unit-6', current_reading: 9587, previous_reading: 9583, used_unit: 4, water_units: 0, electric_bill: 0, waste_bill: 0, room_rent: 0, previous_due: 0, total_payable: 0, paid_amount: 0, collection_date: '2025-12-01' },
        // Unit 07
        { month: '2025-11', unit_id: 'unit-7', current_reading: 7410, previous_reading: 7385, used_unit: 25, water_units: 10, electric_bill: 315, waste_bill: 80, room_rent: 4000, previous_due: 935, total_payable: 5330, paid_amount: 0, collection_date: '2025-12-01' },
        // Unit 08
        { month: '2025-11', unit_id: 'unit-8', current_reading: 10716, previous_reading: 10679, used_unit: 37, water_units: 11, electric_bill: 432, waste_bill: 80, room_rent: 4000, previous_due: 0, total_payable: 4512, paid_amount: 4512, collection_date: '2025-12-01' },
        // Unit 09
        { month: '2025-11', unit_id: 'unit-9', current_reading: 8794, previous_reading: 8739, used_unit: 55, water_units: 13, electric_bill: 522, waste_bill: 80, room_rent: 4000, previous_due: 0, total_payable: 4602, paid_amount: 4602, collection_date: '2025-12-01' },
        // Unit 10
        { month: '2025-11', unit_id: 'unit-10', current_reading: 9143, previous_reading: 9117, used_unit: 26, water_units: 10, electric_bill: 324, waste_bill: 80, room_rent: 4000, previous_due: 11238, total_payable: 15642, paid_amount: 0, collection_date: '2025-12-01' },
        // Unit 11
        { month: '2025-11', unit_id: 'unit-11', current_reading: 10171, previous_reading: 10153, used_unit: 18, water_units: 9, electric_bill: 243, waste_bill: 80, room_rent: 4500, previous_due: 0, total_payable: 4823, paid_amount: 4823, collection_date: '2025-12-01' },
        // Unit 12
        { month: '2025-11', unit_id: 'unit-12', current_reading: 6019, previous_reading: 6006, used_unit: 13, water_units: 9, electric_bill: 198, waste_bill: 80, room_rent: 4000, previous_due: 0, total_payable: 4278, paid_amount: 4278, collection_date: '2025-12-01' },
        // Unit 13
        { month: '2025-11', unit_id: 'unit-13', current_reading: 6916, previous_reading: 6881, used_unit: 35, water_units: 10, electric_bill: 405, waste_bill: 80, room_rent: 4000, previous_due: 17175, total_payable: 21660, paid_amount: 0, collection_date: '2025-12-01' },
        // Unit 14
        { month: '2025-11', unit_id: 'unit-14', current_reading: 10032, previous_reading: 9996, used_unit: 36, water_units: 12, electric_bill: 432, waste_bill: 80, room_rent: 4500, previous_due: 32250, total_payable: 37262, paid_amount: 8000, collection_date: '2025-12-01' },
        // Unit 15
        { month: '2025-11', unit_id: 'unit-15', current_reading: 10712, previous_reading: 10636, used_unit: 76, water_units: 14, electric_bill: 810, waste_bill: 80, room_rent: 6000, previous_due: 11659, total_payable: 18549, paid_amount: 0, collection_date: '2025-12-01' },
        // Unit 16
        { month: '2025-11', unit_id: 'unit-16', current_reading: 20560, previous_reading: 20509, used_unit: 51, water_units: 10, electric_bill: 549, waste_bill: 80, room_rent: 3800, previous_due: 4717, total_payable: 9146, paid_amount: 0, collection_date: '2025-12-01' },
        // Unit 17
        { month: '2025-11', unit_id: 'unit-17', current_reading: 13651, previous_reading: 13539, used_unit: 112, water_units: 10, electric_bill: 1008, waste_bill: 80, room_rent: 4000, previous_due: 3646, total_payable: 8734, paid_amount: 0, collection_date: '2025-12-01' },
      ];

      // Upload October data
      const octoberResponse = await apiCall<UploadResult>('/historical-data/upload', {
        method: 'POST',
        body: JSON.stringify({ records: octoberRecords }),
      });

      // Upload November data
      const novemberResponse = await apiCall<UploadResult>('/historical-data/upload', {
        method: 'POST',
        body: JSON.stringify({ records: novemberRecords }),
      });

      // Upload water readings
      const waterReadings = [
        { month: '2025-10', previous_reading: 10709 - 199, current_reading: 10709, total_used_unit: 199 },
        { month: '2025-11', previous_reading: 10709, current_reading: 10852, total_used_unit: 143 },
      ];

      const waterResponse = await apiCall<UploadResult>('/historical-data/water-readings', {
        method: 'POST',
        body: JSON.stringify({ readings: waterReadings }),
      });

      // Upload monthly rates
      const monthlyRates = [
        { month: '2025-10', electric_unit_rate_bdt: 9, waste_management_rate_per_unit: 80 },
        { month: '2025-11', electric_unit_rate_bdt: 9, waste_management_rate_per_unit: 80 },
      ];

      const ratesResponse = await apiCall<UploadResult>('/historical-data/monthly-rates', {
        method: 'POST',
        body: JSON.stringify({ rates: monthlyRates }),
      });

      // Combine results
      const totalSuccess = (octoberResponse.successCount || 0) + (novemberResponse.successCount || 0);
      const totalErrors = (octoberResponse.errorCount || 0) + (novemberResponse.errorCount || 0);
      const allErrors = [...(octoberResponse.errors || []), ...(novemberResponse.errors || [])];

      setUploadResult({
        success: true,
        message: `ঐতিহাসিক ডেটা আপলোড সম্পন্ন হয়েছে। সফল: ${totalSuccess}, ত্রুটি: ${totalErrors}`,
        successCount: totalSuccess,
        errorCount: totalErrors,
        errors: allErrors.length > 0 ? allErrors : undefined,
      });

      toast.success('ঐতিহাসিক ডেটা সফলভাবে আপলোড হয়েছে');
    } catch (error: any) {
      console.error('Error uploading historical data:', error);
      setUploadResult({
        success: false,
        message: `ডেটা আপলোড ব্যর্থ হয়েছে: ${error.message}`,
      });
      toast.error('ডেটা আপলোড ব্যর্থ হয়েছে');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="container mx-auto p-4 md:p-6 max-w-4xl">
      <Card>
        <CardHeader>
          <CardTitle>ঐতিহাসিক ডেটা আপলোড</CardTitle>
          <CardDescription>
            অক্টোবর ও নভেম্বর ২০২৫ এর ঐতিহাসিক বিল ও পেমেন্ট ডেটা ডাটাবেসে আপলোড করুন
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-4">
            <div className="bg-blue-50 dark:bg-blue-950 p-4 rounded-lg border border-blue-200 dark:border-blue-800">
              <h3 className="font-medium mb-2">আপলোড করা হবে:</h3>
              <ul className="space-y-1 text-sm">
                <li>• অক্টোবর ২০২৫ এর সকল ইউনিটের বিল ও পেমেন্ট</li>
                <li>• নভেম্বর ২০২৫ এর সকল ইউনিটের বিল ও পেমেন্ট</li>
                <li>• পানির মিটার রিডিং (অক্টোবর ও নভেম্বর)</li>
                <li>• মাসিক রেট (বিদ্যুৎ ও বর্জ্য)</li>
              </ul>
            </div>

            <div className="bg-yellow-50 dark:bg-yellow-950 p-4 rounded-lg border border-yellow-200 dark:border-yellow-800">
              <h3 className="font-medium mb-2 flex items-center gap-2">
                <AlertCircle className="h-4 w-4" />
                সতর্কতা:
              </h3>
              <p className="text-sm">
                এই অপারেশনটি ডাটাবেসে নতুন ডেটা যোগ করবে। ইতিমধ্যে যদি এই মাসগুলির ডেটা থাকে,
                তাহলে ডুপ্লিকেট এন্ট্রি তৈরি হতে পারে। নিশ্চিত হন যে আপনি এই ডেটা আগে আপলোড করেননি।
              </p>
            </div>

            <Button
              onClick={uploadHistoricalData}
              disabled={isUploading}
              className="w-full"
              size="lg"
            >
              {isUploading ? (
                <>
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  আপলোড হচ্ছে...
                </>
              ) : (
                <>
                  <Upload className="mr-2 h-5 w-5" />
                  ঐতিহাসিক ডেটা আপলোড করুন
                </>
              )}
            </Button>

            {uploadResult && (
              <Alert variant={uploadResult.success ? 'default' : 'destructive'}>
                <div className="flex items-start gap-2">
                  {uploadResult.success ? (
                    <CheckCircle2 className="h-5 w-5 text-green-600" />
                  ) : (
                    <AlertCircle className="h-5 w-5" />
                  )}
                  <div className="flex-1">
                    <AlertDescription>
                      <p className="font-medium mb-2">{uploadResult.message}</p>
                      {uploadResult.errors && uploadResult.errors.length > 0 && (
                        <div className="mt-2">
                          <p className="font-medium text-sm mb-1">ত্রুটি:</p>
                          <ul className="text-sm space-y-1 pl-4">
                            {uploadResult.errors.map((error, index) => (
                              <li key={index} className="list-disc">
                                {error}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </AlertDescription>
                  </div>
                </div>
              </Alert>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}