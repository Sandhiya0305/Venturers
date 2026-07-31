import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabaseUrl = process.env.SUPABASE_URL;
// Support both the new spec name and the legacy name for backward compatibility
const supabaseServiceKey = process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY;

if (!supabaseUrl) {
  throw new Error('Missing required environment variable: SUPABASE_URL. In Vercel, add it under Project Settings > Environment Variables.');
}

if (!supabaseServiceKey) {
  console.warn('WARNING: SUPABASE_SERVICE_KEY is missing; falling back to anon key (RLS will apply).');
}

// Service role client for server-side operations (bypasses RLS)
export const supabase = supabaseServiceKey
  ? createClient(supabaseUrl, supabaseServiceKey)
  : createClient(supabaseUrl, supabaseAnonKey || 'anon-placeholder');
