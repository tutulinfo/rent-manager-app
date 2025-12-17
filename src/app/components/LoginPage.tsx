import { useState, useEffect } from 'react';
import { Lock, User } from 'lucide-react';
import { projectId, publicAnonKey } from '../../../utils/supabase/info';
import { createClient } from '@supabase/supabase-js';

interface LoginPageProps {
  onLogin: (token: string, refreshToken?: string) => void;
}

export function LoginPage({ onLogin }: LoginPageProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [creatingAccount, setCreatingAccount] = useState(false);

  // Check if there's an invalid token on mount
  useEffect(() => {
    const hasToken = localStorage.getItem('access_token');
    if (hasToken) {
      setError('আপনার সেশনের মেয়াদ শেষ হয়ে গেছে। দয়া করে পুনরায় লগইন করুন।');
      // Clear invalid tokens
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
    }
  }, []);

  // Create owner account on first load
  const handleCreateOwnerAccount = async () => {
    setCreatingAccount(true);
    setError('');

    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-ec69e160/signup`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${publicAnonKey}`,
          },
          body: JSON.stringify({
            email: 'tutul.contact@gmail.com',
            password: 'Home@2020',
            name: 'Owner',
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Account creation failed');
      }

      alert('✅ মালিকের অ্যাকাউন্ট তৈরি হয়েছে!\n\nEmail: tutul.contact@gmail.com\nPassword: Home@2020\n\nএখন লগইন করুন।');
      
      // Auto-fill the form
      setEmail('tutul.contact@gmail.com');
      setPassword('Home@2020');
    } catch (err: any) {
      // If account already exists, that's fine
      if (err.message.includes('already') || err.message.includes('exists')) {
        setEmail('tutul.contact@gmail.com');
        setPassword('Home@2020');
        setError('অ্যাকাউন্ট ইতিমধ্যে তৈরি আছে। লগইন করুন।');
      } else {
        setError(err.message || 'অ্যাকাউন্ট তৈরি করতে ব্যর্থ');
      }
      console.error(err);
    } finally {
      setCreatingAccount(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const supabase = createClient(
        `https://${projectId}.supabase.co`,
        publicAnonKey
      );

      const { data, error: authError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (authError) {
        throw authError;
      }

      if (data.session?.access_token) {
        localStorage.setItem('access_token', data.session.access_token);
        if (data.session?.refresh_token) {
          localStorage.setItem('refresh_token', data.session.refresh_token);
        }
        onLogin(data.session.access_token, data.session.refresh_token);
      } else {
        throw new Error('লগইন সফল হয়নি');
      }
    } catch (err: any) {
      setError(err.message || 'লগইন করতে ব্যর্থ। ইমেইল এবং পাসওয়ার্ড যাচাই করুন।');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="size-full flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-lg shadow-xl p-8">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-100 rounded-full mb-4">
              <Lock className="w-8 h-8 text-blue-600" />
            </div>
            <h1 className="text-2xl font-bold text-gray-800 mb-2">
              ভাড়া ব্যবস্থাপনা সিস্টেম
            </h1>
            <p className="text-gray-600">মালিক লগইন</p>
          </div>

          {/* Login Form */}
          <form onSubmit={handleLogin} className="space-y-6">
            <div>
              <label className="block text-gray-700 mb-2">
                ইমেইল <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <User className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="আপনার ইমেইল"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-gray-700 mb-2">
                পাসওয়ার্ড <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Lock className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="আপনার পাসওয়ার্ড"
                  required
                />
              </div>
            </div>

            {error && (
              <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-red-700 text-sm">{error}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'লগইন হচ্ছে...' : 'লগইন করুন'}
            </button>

            {/* Create Account Button */}
            <button
              type="button"
              onClick={handleCreateOwnerAccount}
              disabled={creatingAccount}
              className="w-full py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {creatingAccount ? 'অ্যাকাউন্ট তৈরি হচ্ছে...' : '🔑 মালিকের অ্যাকাউন্ট তৈরি করুন'}
            </button>
          </form>

          {/* Footer */}
          <div className="mt-6 text-center">
            <p className="text-sm text-gray-500">
              এই সিস্টেমটি শুধুমাত্র মালিকের জন্য। কোনো পাবলিক বা গেস্ট অ্যাক্সেস নেই।
            </p>
          </div>
        </div>

        {/* Help Text */}
        <div className="mt-6 text-center">
          <p className="text-sm text-gray-600">
            প্রথমবার ব্যবহার করছেন? হোম পেজ থেকে "Initialize Database" বাটনে ক্লিক করুন।
          </p>
        </div>
      </div>
    </div>
  );
}