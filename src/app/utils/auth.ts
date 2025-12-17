import { projectId, publicAnonKey } from '../../../utils/supabase/info';

// Refresh access token using refresh token
export const refreshAccessToken = async (refreshToken: string): Promise<boolean> => {
  try {
    const response = await fetch(
      `https://${projectId}.supabase.co/auth/v1/token?grant_type=refresh_token`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': publicAnonKey,
        },
        body: JSON.stringify({ refresh_token: refreshToken }),
      }
    );

    if (response.ok) {
      const data = await response.json();
      localStorage.setItem('access_token', data.access_token);
      if (data.refresh_token) {
        localStorage.setItem('refresh_token', data.refresh_token);
      }
      return true;
    }
    return false;
  } catch (error) {
    console.error('Token refresh error:', error);
    return false;
  }
};

// Handle logout
export const handleLogout = () => {
  localStorage.removeItem('access_token');
  localStorage.removeItem('refresh_token');
  window.location.reload(); // Force reload to show login page
};

// Wrapper for API calls with automatic token refresh
export const fetchWithAuth = async (url: string, options: RequestInit = {}): Promise<Response> => {
  const token = localStorage.getItem('access_token');
  
  // Retry logic for network issues
  let lastError: Error | null = null;
  const maxRetries = 3;
  
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const response = await fetch(url, {
        ...options,
        headers: {
          ...options.headers,
          'Authorization': `Bearer ${token}`,
        },
      });

      // If 401 error, try to refresh token and retry once
      if (response.status === 401) {
        const refreshToken = localStorage.getItem('refresh_token');
        if (refreshToken) {
          const refreshed = await refreshAccessToken(refreshToken);
          if (refreshed) {
            // Retry with new token
            const newToken = localStorage.getItem('access_token');
            return fetch(url, {
              ...options,
              headers: {
                ...options.headers,
                'Authorization': `Bearer ${newToken}`,
              },
            });
          }
        }
        // Token refresh failed, logout
        handleLogout();
        throw new Error('Session expired. Please login again.');
      }

      return response;
    } catch (error: any) {
      lastError = error;
      
      // Don't retry on auth errors
      if (error.message === 'Session expired. Please login again.') {
        throw error;
      }
      
      // Handle network errors with retry
      if (error.message === 'Failed to fetch' || error.name === 'TypeError' || error.message?.includes('network')) {
        console.error(`Network error on attempt ${attempt}:`, error.message);
        
        if (attempt < maxRetries) {
          // Wait before retrying (exponential backoff)
          await new Promise(resolve => setTimeout(resolve, 500 * attempt));
          console.log(`Retrying request (attempt ${attempt + 1}/${maxRetries})...`);
          continue;
        } else {
          throw new Error('নেটওয়ার্ক সমস্যা - সার্ভারে সংযোগ করতে ব্যর্থ। অনুগ্রহ করে আপনার ইন্টারনেট সংযোগ চেক করুন।');
        }
      }
      
      throw error;
    }
  }
  
  // Should not reach here, but just in case
  throw lastError || new Error('Unknown error');
};