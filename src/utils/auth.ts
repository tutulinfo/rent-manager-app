import { projectId, publicAnonKey } from '../../utils/supabase/info';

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

export const handleLogout = () => {
  localStorage.removeItem('access_token');
  localStorage.removeItem('refresh_token');
  window.location.reload();
};

export const fetchWithAuth = async (url: string, options: RequestInit = {}): Promise<Response> => {
  const token = localStorage.getItem('access_token');
  
  if (!token) {
    console.error('No access token found, logging out');
    handleLogout();
    throw new Error('No access token found');
  }

  try {
    const response = await fetch(url, {
      ...options,
      headers: {
        ...options.headers,
        'Authorization': `Bearer ${token}`,
        'apikey': publicAnonKey,
      },
    });

    // If 401 error, try to refresh token and retry once
    if (response.status === 401) {
      console.log('Got 401, attempting token refresh...');
      const refreshToken = localStorage.getItem('refresh_token');
      if (refreshToken) {
        const refreshed = await refreshAccessToken(refreshToken);
        if (refreshed) {
          console.log('Token refreshed successfully, retrying request');
          // Retry with new token
          const newToken = localStorage.getItem('access_token');
          return fetch(url, {
            ...options,
            headers: {
              ...options.headers,
              'Authorization': `Bearer ${newToken}`,
              'apikey': publicAnonKey,
            },
          });
        }
      }
      // Token refresh failed, logout
      console.error('Token refresh failed, logging out');
      handleLogout();
      throw new Error('Session expired. Please login again.');
    }

    return response;
  } catch (error) {
    console.error('Fetch error:', error);
    // If it's a network error, provide more details
    if (error instanceof TypeError && error.message === 'Failed to fetch') {
      throw new Error('নেটওয়ার্ক সমস্যা - সার্ভারে সংযোগ করতে ব্যর্থ। অনুগ্রহ করে আপনার ইন্টারনেট সংযোগ চেক করুন।');
    }
    throw error;
  }
};