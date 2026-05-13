import { type SupabaseClient, createClient } from '@supabase/supabase-js';

import { getEnv } from '@lab/config/env';

let cached: SupabaseClient | undefined;

export function getAdminClient(): SupabaseClient {
  if (cached) return cached;
  const env = getEnv();
  if (!env.NEXT_PUBLIC_SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error(
      'Missing Supabase admin credentials. service_role must never reach the browser.',
    );
  }
  cached = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return cached;
}
