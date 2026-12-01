import { createClient } from '@supabase/supabase-js';
import { getSupabaseConfig } from './supabase-config.js';

let client;
export function getSupabase() {
  if (!client) {
    const { url, serviceRoleKey } = getSupabaseConfig();
    client = createClient(url, serviceRoleKey, { auth: { persistSession: false, autoRefreshToken: false } });
  }
  return client;
}
