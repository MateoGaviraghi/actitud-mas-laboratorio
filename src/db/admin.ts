import { type SupabaseClient, createClient } from '@supabase/supabase-js';

import { getEnv } from '@/config/env.js';

let cached: SupabaseClient | undefined;

export function getAdminClient(): SupabaseClient {
  if (cached) return cached;
  const env = getEnv();
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error('Missing Supabase admin credentials. service_role must never reach a client.');
  }
  cached = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return cached;
}
