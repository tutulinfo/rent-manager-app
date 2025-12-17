import { createClient } from "jsr:@supabase/supabase-js@2";
import { Context } from "npm:hono";

// Initialize Supabase client for admin operations
export const getSupabaseClient = () => {
  const url = Deno.env.get('SUPABASE_URL') || '';
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
  
  console.log('Admin client - URL exists:', !!url, 'Key exists:', !!key);
  
  return createClient(url, key);
};

// Initialize Supabase client for user token verification
export const getSupabaseClientForAuth = () => {
  const url = Deno.env.get('SUPABASE_URL') || '';
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY') || '';
  
  console.log('Auth client - URL exists:', !!url, 'Anon Key exists:', !!anonKey);
  
  // If ANON_KEY is not available, fall back to checking if it's available as a different name
  const key = anonKey || Deno.env.get('SUPABASE_KEY') || '';
  
  if (!key) {
    console.error('WARNING: No SUPABASE_ANON_KEY found! Available env vars:', Object.keys(Deno.env.toObject()));
  }
  
  return createClient(url, key);
};

// Middleware to verify user authentication
export const requireAuth = async (c: Context, next: () => Promise<void>) => {
  const accessToken = c.req.header('Authorization')?.split(' ')[1];
  
  if (!accessToken) {
    console.log('No access token provided in request');
    return c.json({ error: 'No access token provided' }, 401);
  }

  console.log('Validating token (first 20 chars):', accessToken.substring(0, 20) + '...');

  // Use ANON_KEY client to validate user tokens
  const supabase = getSupabaseClientForAuth();
  
  // Retry logic for connection issues
  let lastError = null;
  let user = null;
  
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const { data, error } = await supabase.auth.getUser(accessToken);
      
      if (error) {
        lastError = error;
        console.log(`Authentication attempt ${attempt} failed:`, error.message);
        
        // If it's a connection error, retry
        if (error.message?.includes('connection') || error.message?.includes('network') || error.message?.includes('reset')) {
          if (attempt < 3) {
            console.log(`Retrying authentication (attempt ${attempt + 1}/3)...`);
            await new Promise(resolve => setTimeout(resolve, 500 * attempt)); // Exponential backoff
            continue;
          }
        } else {
          // For non-connection errors, don't retry
          break;
        }
      } else {
        user = data.user;
        break;
      }
    } catch (err: any) {
      lastError = err;
      console.error(`Authentication attempt ${attempt} error:`, err.message);
      
      // Retry on network/connection errors
      if (attempt < 3 && (err.message?.includes('connection') || err.message?.includes('network') || err.message?.includes('reset'))) {
        console.log(`Retrying authentication (attempt ${attempt + 1}/3)...`);
        await new Promise(resolve => setTimeout(resolve, 500 * attempt));
        continue;
      } else {
        break;
      }
    }
  }

  if (!user) {
    console.log('Authentication failed after all retries:', lastError);
    return c.json({ 
      error: 'Unauthorized - Invalid or expired token', 
      code: 401, 
      message: lastError?.message || 'Invalid JWT' 
    }, 401);
  }

  console.log('User authenticated successfully:', user.email);

  // Store user in context for route handlers
  c.set('userId', user.id);
  c.set('userEmail', user.email);
  
  await next();
};

// Sign up new owner (should only be called once to create the owner account)
export const signUpOwner = async (email: string, password: string, name: string) => {
  const supabase = getSupabaseClient();
  
  const { data, error } = await supabase.auth.admin.createUser({
    email,
    password,
    user_metadata: { name },
    // Automatically confirm the user's email since an email server hasn't been configured.
    email_confirm: true
  });

  if (error) {
    console.log('Error creating owner account during signup:', error);
    throw error;
  }

  return data;
};