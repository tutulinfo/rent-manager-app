import { useState, useEffect } from 'react';
import { Receipt, Plus, Trash2 } from 'lucide-react';
import { projectId, publicAnonKey } from '../../../utils/supabase/info';

interface Expense {
  expense_id: string;
  month: string;
  category: string;
  description: string;
  amount: number;
  expense_date: string;
}

const EXPENSE_CATEGORIES = [
  'মেরামত ও রক্ষণাবেক্ষণ',
  'বিদ্যুৎ বিল',
  'পানি বিল',
  'পরিষ্কার ও স্বাস্থ্য',
  'নিরাপত্তা',
  'বেতন',
  'ট্যাক্স ও ফি',
  'অন্যান্য',
];

export function ExpensesPage() {
  const [selectedMonth, setSelectedMonth] = useState('');
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);

  useEffect(() => {
    // Set default month to current month
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    setSelectedMonth(`${year}-${month}`);
  }, []);

  useEffect(() => {
    if (selectedMonth) {
      loadExpenses();
    }
  }, [selectedMonth]);

  const loadExpenses = async () => {
    setLoading(true);
    setError('');

    try {
      const authToken = localStorage.getItem('access_token');
      const headers = {
        'Authorization': `Bearer ${authToken || publicAnonKey}`,
      };

      const res = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-ec69e160/expenses`,
        { headers }
      );
      const data = await res.json();
      const allExpenses = data.expenses || [];
      
      // Filter by selected month
      const monthExpenses = allExpenses.filter(
        (exp: Expense) => exp.month === selectedMonth
      );
      setExpenses(monthExpenses);
    } catch (err) {
      setError('তথ্য লোড করতে ব্যর্থ');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteExpense = async (expenseId: string) => {
    if (!confirm('আপনি কি এই খরচটি মুছে ফেলতে চান?')) {
      return;
    }

    try {
      const authToken = localStorage.getItem('access_token');
      const headers = {
        'Authorization': `Bearer ${authToken || publicAnonKey}`,
      };

      const res = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-ec69e160/expenses/${expenseId}`,
        { method: 'DELETE', headers }
      );

      if (!res.ok) {
        throw new Error('খরচ মুছে ফেলতে ব্যর্থ');
      }

      setSuccess('খরচ সফলভাবে মুছে ফেলা হয়েছে');
      loadExpenses();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'খরচ মুছে ফেলতে ব্যর্থ');
      console.error(err);
    }
  };

  // Calculate totals
  const totalExpenses = expenses.reduce((sum, exp) => sum + exp.amount, 0);
  
  // Category-wise totals
  const categoryTotals = EXPENSE_CATEGORIES.map(category => ({
    category,
    total: expenses
      .filter(exp => exp.category === category)
      .reduce((sum, exp) => sum + exp.amount, 0),
  })).filter(item => item.total > 0);

  // Get available months from all expenses
  const [allMonths, setAllMonths] = useState<string[]>([]);
  useEffect(() => {
    const loadAllMonths = async () => {
      try {
        const authToken = localStorage.getItem('access_token');
        const headers = {
          'Authorization': `Bearer ${authToken || publicAnonKey}`,
        };

        const res = await fetch(
          `https://${projectId}.supabase.co/functions/v1/make-server-ec69e160/expenses`,
          { headers }
        );
        const data = await res.json();
        const allExpenses = data.expenses || [];
        
        const months = Array.from(new Set(allExpenses.map((exp: Expense) => exp.month)))
          .sort()
          .reverse();
        setAllMonths(months);
      } catch (err) {
        console.error(err);
      }
    };
    loadAllMonths();
  }, [expenses]);

  return (
    <div className="size-full overflow-auto bg-gray-50 p-4 md:p-6">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <Receipt className="w-8 h-8 text-orange-600" />
              <h1 className="text-blue-600">মাসিক খরচ</h1>
            </div>
            <button
              onClick={() => setShowAddModal(true)}
              className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
            >
              <Plus className="w-4 h-4" />
              নতুন খরচ যোগ করুন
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

        {success && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-4 text-green-700">
            {success}
          </div>
        )}

        {/* Monthly Summary */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-blue-600 mb-4">মাসিক সারাংশ</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-orange-50 p-4 rounded-lg">
              <p className="text-sm text-gray-600 mb-1">মোট খরচ</p>
              <p className="text-2xl font-semibold text-orange-600">৳{totalExpenses.toFixed(2)}</p>
            </div>
            <div className="bg-blue-50 p-4 rounded-lg">
              <p className="text-sm text-gray-600 mb-1">মোট এন্ট্রি</p>
              <p className="text-2xl font-semibold text-blue-600">{expenses.length}</p>
            </div>
            <div className="bg-purple-50 p-4 rounded-lg">
              <p className="text-sm text-gray-600 mb-1">ক্যাটাগরি</p>
              <p className="text-2xl font-semibold text-purple-600">{categoryTotals.length}</p>
            </div>
          </div>
        </div>

        {/* Category-wise Totals */}
        {categoryTotals.length > 0 && (
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-blue-600 mb-4">ক্যাটাগরি অনুযায়ী খরচ</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {categoryTotals.map(item => (
                <div key={item.category} className="border border-gray-200 rounded-lg p-4">
                  <p className="text-sm text-gray-600 mb-1">{item.category}</p>
                  <p className="text-xl font-semibold text-gray-800">৳{item.total.toFixed(2)}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Expenses List */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-blue-600 mb-4">খরচের তালিকা</h2>
          
          {loading ? (
            <div className="text-center py-8 text-gray-500">তথ্য লোড হচ্ছে...</div>
          ) : expenses.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-gray-700 border-b">তারিখ</th>
                    <th className="px-4 py-3 text-left text-gray-700 border-b">ক্যাটাগরি</th>
                    <th className="px-4 py-3 text-left text-gray-700 border-b">বিবরণ</th>
                    <th className="px-4 py-3 text-right text-gray-700 border-b">পরিমাণ</th>
                    <th className="px-4 py-3 text-center text-gray-700 border-b">অ্যাকশন</th>
                  </tr>
                </thead>
                <tbody>
                  {expenses.map(expense => (
                    <tr key={expense.expense_id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 border-b text-gray-700">{expense.expense_date}</td>
                      <td className="px-4 py-3 border-b text-gray-700">{expense.category}</td>
                      <td className="px-4 py-3 border-b text-gray-700">{expense.description}</td>
                      <td className="px-4 py-3 border-b text-right text-gray-800 font-medium">
                        ৳{expense.amount.toFixed(2)}
                      </td>
                      <td className="px-4 py-3 border-b text-center">
                        <button
                          onClick={() => handleDeleteExpense(expense.expense_id)}
                          className="text-red-600 hover:text-red-800 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              {selectedMonth} মাসে কোনো খরচ যোগ করা হয়নি
            </div>
          )}
        </div>
      </div>

      {/* Add Expense Modal */}
      {showAddModal && (
        <AddExpenseModal
          selectedMonth={selectedMonth}
          onClose={() => setShowAddModal(false)}
          onSuccess={() => {
            setShowAddModal(false);
            setSuccess('খরচ সফলভাবে যোগ করা হয়েছে');
            loadExpenses();
          }}
        />
      )}
    </div>
  );
}

// Add Expense Modal Component
interface AddExpenseModalProps {
  selectedMonth: string;
  onClose: () => void;
  onSuccess: () => void;
}

function AddExpenseModal({ selectedMonth, onClose, onSuccess }: AddExpenseModalProps) {
  const [formData, setFormData] = useState({
    category: EXPENSE_CATEGORIES[0],
    description: '',
    amount: 0,
    expense_date: '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    // Set default date to today
    setFormData(prev => ({
      ...prev,
      expense_date: new Date().toISOString().split('T')[0],
    }));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.description || formData.amount <= 0) {
      setError('দয়া করে সকল তথ্য পূরণ করুন');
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

      const expenseId = `expense-${Date.now()}`;
      const expenseData = {
        expense_id: expenseId,
        month: selectedMonth,
        category: formData.category,
        description: formData.description,
        amount: formData.amount,
        expense_date: formData.expense_date,
      };

      const res = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-ec69e160/expenses`,
        {
          method: 'POST',
          headers,
          body: JSON.stringify(expenseData),
        }
      );

      if (!res.ok) {
        throw new Error('খরচ যোগ করতে ব্যর্থ');
      }

      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'খরচ যোগ করতে ব্যর্থ');
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
        <div className="p-6">
          <h2 className="text-blue-600 mb-6">নতুন খরচ যোগ করুন</h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-gray-700 mb-2">
                ক্যাটাগরি <span className="text-red-500">*</span>
              </label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {EXPENSE_CATEGORIES.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-gray-700 mb-2">
                বিবরণ <span className="text-red-500">*</span>
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                rows={3}
                required
              />
            </div>

            <div>
              <label className="block text-gray-700 mb-2">
                পরিমাণ (টাকা) <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                value={formData.amount || ''}
                onChange={(e) => setFormData({ ...formData, amount: parseFloat(e.target.value) || 0 })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                min="0"
                step="0.01"
                required
              />
            </div>

            <div>
              <label className="block text-gray-700 mb-2">
                তারিখ <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                value={formData.expense_date}
                onChange={(e) => setFormData({ ...formData, expense_date: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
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