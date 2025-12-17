import { useState, useEffect } from 'react';
import { Dashboard } from './components/Dashboard';
import { MeterCollectionModal } from './components/MeterCollectionModal';
import { PaymentsModal } from './components/PaymentsModal';
import { UnitDetailsPage } from './components/UnitDetailsPage';
import { ExpensesPage } from './components/ExpensesPage';
import { ReportsPage } from './components/ReportsPage';
import { LoginPage } from './components/LoginPage';
import { HistoricalDataUpload } from './components/HistoricalDataUpload';
import { projectId, publicAnonKey } from '../../utils/supabase/info';
import { Home, FileText, Receipt, LogOut, Database } from 'lucide-react';

type Page = 'home' | 'unit' | 'expenses' | 'reports' | 'historical-upload';

export default function App() {
  const [showMeterModal, setShowMeterModal] = useState(false);
  const [showPaymentsModal, setShowPaymentsModal] = useState(false);
  const [initMessage, setInitMessage] = useState('');
  const [resetMessage, setResetMessage] = useState('');
  const [currentPage, setCurrentPage] = useState<Page>('home');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [showSidebar, setShowSidebar] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [isInitializing, setIsInitializing] = useState(false);

  // Check authentication on mount
  useEffect(() => {
    try {
      checkAuth();
    } catch (error) {
      console.error('Error during auth check:', error);
      setLoadError(true);
      setIsCheckingAuth(false);
    }
  }, []);

  const checkAuth = () => {
    const token = localStorage.getItem('access_token');
    
    if (!token) {
      setIsAuthenticated(false);
      setIsCheckingAuth(false);
      return;
    }

    // Token exists, consider user authenticated
    setIsAuthenticated(true);
    setIsCheckingAuth(false);
  };

  const handleLogin = (token: string, refreshToken?: string) => {
    localStorage.setItem('access_token', token);
    if (refreshToken) {
      localStorage.setItem('refresh_token', refreshToken);
    }
    setIsAuthenticated(true);
  };

  const handleLogout = () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    setIsAuthenticated(false);
    setCurrentPage('home');
  };

  // Show loading while checking auth
  if (isCheckingAuth) {
    return (
      <div className="size-full flex items-center justify-center bg-gray-50">
        <div className="text-gray-600">লোড হচ্ছে...</div>
      </div>
    );
  }

  // Show login page if not authenticated
  if (!isAuthenticated) {
    return <LoginPage onLogin={handleLogin} />;
  }

  const handleReset = async () => {
    if (!confirm('আপনি কি সমস্ত ডেটা মুছে ফেলতে চান? এই কাজটি পূর্বাবস্থায় ফেরানো যাবে না!')) {
      return;
    }
    
    setIsResetting(true);
    setResetMessage('');
    
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-ec69e160/reset`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${publicAnonKey}`,
          },
        }
      );
      const data = await response.json();
      
      if (data.success) {
        setResetMessage(`✅ ${data.message}`);
        // Reload page after 1 second
        setTimeout(() => window.location.reload(), 1000);
      } else {
        setResetMessage(`❌ ত্রুটি: ${data.error || 'রিসেট ব্যর্থ হয়েছে'}`);
      }
    } catch (error) {
      setResetMessage(`❌ ত্রুটি: ${error}`);
      console.error('Reset error:', error);
    } finally {
      setIsResetting(false);
    }
  };

  const handleInitialize = async () => {
    setIsInitializing(true);
    setInitMessage('');
    
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-ec69e160/initialize`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${publicAnonKey}`,
          },
        }
      );
      const data = await response.json();
      
      if (data.success) {
        setInitMessage(`✅ ${data.message}`);
        // Reload page after 1 second
        setTimeout(() => window.location.reload(), 1000);
      } else {
        setInitMessage(`❌ ত্রুটি: ${data.error || 'ইনিশিয়ালাইজ ব্যর্থ হয়েছে'}`);
      }
    } catch (error) {
      setInitMessage(`❌ ত্রুটি: ${error}`);
      console.error('Initialization error:', error);
    } finally {
      setIsInitializing(false);
    }
  };

  return (
    <div className="size-full flex flex-col md:flex-row bg-gray-50">
      {/* Mobile Top Navigation */}
      <div className="md:hidden bg-blue-900 text-white p-4 flex items-center justify-between">
        <div>
          <h1 className="font-bold">ভাড়া ম্যানেজার</h1>
        </div>
        <button
          onClick={handleLogout}
          className="p-2 hover:bg-blue-800 rounded transition-colors"
        >
          <LogOut className="w-5 h-5" />
        </button>
      </div>

      {/* Sidebar Navigation - Desktop */}
      <div className="hidden md:flex w-64 bg-blue-900 text-white flex-col">
        <div className="p-6 border-b border-blue-800">
          <h1 className="font-bold text-xl">ভাড়া ম্যানেজার</h1>
          <p className="text-sm text-blue-200 mt-1">Rental Management</p>
        </div>

        <nav className="flex-1 p-4 space-y-2">
          <button
            onClick={() => setCurrentPage('home')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
              currentPage === 'home' ? 'bg-blue-700' : 'hover:bg-blue-800'
            }`}
          >
            <Home className="w-5 h-5" />
            হোম পেজ
          </button>

          <button
            onClick={() => setCurrentPage('unit')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
              currentPage === 'unit' ? 'bg-blue-700' : 'hover:bg-blue-800'
            }`}
          >
            <FileText className="w-5 h-5" />
            ইউনিট বিস্তারত
          </button>

          <button
            onClick={() => setCurrentPage('expenses')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
              currentPage === 'expenses' ? 'bg-blue-700' : 'hover:bg-blue-800'
            }`}
          >
            <Receipt className="w-5 h-5" />
            মাসিক খরচ
          </button>

          <button
            onClick={() => setCurrentPage('reports')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
              currentPage === 'reports' ? 'bg-blue-700' : 'hover:bg-blue-800'
            }`}
          >
            <FileText className="w-5 h-5" />
            রিপোর্ট ও প্রিন্ট
          </button>

          <button
            onClick={() => setCurrentPage('historical-upload')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
              currentPage === 'historical-upload' ? 'bg-blue-700' : 'hover:bg-blue-800'
            }`}
          >
            <Database className="w-5 h-5" />
            হিস্টোরিকাল ডাটা আপলোড
          </button>
        </nav>

        <div className="p-4 border-t border-blue-800">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-blue-800 transition-colors text-red-300"
          >
            <LogOut className="w-5 h-5" />
            লগ আউট
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-auto pb-16 md:pb-0">
        {currentPage === 'unit' ? (
          <UnitDetailsPage onBack={() => setCurrentPage('home')} />
        ) : currentPage === 'expenses' ? (
          <ExpensesPage />
        ) : currentPage === 'reports' ? (
          <ReportsPage />
        ) : currentPage === 'historical-upload' ? (
          <HistoricalDataUpload />
        ) : (
          <Dashboard 
            onOpenMeterCollection={() => setShowMeterModal(true)}
            onOpenAddPayment={() => setShowPaymentsModal(true)}
          />
        )}
      </div>

      {/* Mobile Bottom Navigation */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 flex items-center justify-around py-2">
        <button
          onClick={() => setCurrentPage('home')}
          className={`flex flex-col items-center gap-1 px-3 py-2 ${
            currentPage === 'home' ? 'text-blue-600' : 'text-gray-600'
          }`}
        >
          <Home className="w-5 h-5" />
          <span className="text-xs">হোম</span>
        </button>
        <button
          onClick={() => setCurrentPage('unit')}
          className={`flex flex-col items-center gap-1 px-3 py-2 ${
            currentPage === 'unit' ? 'text-blue-600' : 'text-gray-600'
          }`}
        >
          <FileText className="w-5 h-5" />
          <span className="text-xs">বিস্তারিত</span>
        </button>
        <button
          onClick={() => setCurrentPage('expenses')}
          className={`flex flex-col items-center gap-1 px-3 py-2 ${
            currentPage === 'expenses' ? 'text-blue-600' : 'text-gray-600'
          }`}
        >
          <Receipt className="w-5 h-5" />
          <span className="text-xs">খরচ</span>
        </button>
        <button
          onClick={() => setCurrentPage('reports')}
          className={`flex flex-col items-center gap-1 px-3 py-2 ${
            currentPage === 'reports' ? 'text-blue-600' : 'text-gray-600'
          }`}
        >
          <FileText className="w-5 h-5" />
          <span className="text-xs">রিপোর্ট</span>
        </button>
      </div>

      {/* Meter Collection Modal */}
      <MeterCollectionModal 
        isOpen={showMeterModal}
        onClose={() => setShowMeterModal(false)}
      />

      {/* Payments Modal */}
      <PaymentsModal
        isOpen={showPaymentsModal}
        onClose={() => setShowPaymentsModal(false)}
      />
    </div>
  );
}