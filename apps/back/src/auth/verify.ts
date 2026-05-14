import { createClient } from '@supabase/supabase-js';

import { getEnv } from '@/config/env.js';

import { UnauthorizedError } from './policies.js';
import type { Session } from './session.js';

/**
 * Verifies a Supabase JWT and resolves a Session.
 * Throws UnauthorizedError if the token is missing or invalid.
 */
export async function verifyAuthHeader(authHeader: string | undefined): Promise<Session> {
  if (!authHeader) {
    throw new UnauthorizedError('Missing Authorization header');
  }
  const match = /^Bearer\s+(.+)$/i.exec(authHeader);
  if (!match || !match[1]) {
    throw new UnauthorizedError('Malformed Authorization header');
  }
  const token = match[1];

  const env = getEnv();
  if (!env.SUPABASE_URL || !env.SUPABASE_ANON_KEY) {
    throw new Error('Supabase env not configured on the server.');
  }

  const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });

  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data.user) {
    throw new UnauthorizedError('Invalid token');
  }

  const role = (data.user.app_metadata?.role as Session['role'] | undefined) ?? undefined;
  if (!role) {
    throw new UnauthorizedError('User has no role assigned');
  }

  return {
    userId: data.user.id,
    email: data.user.email ?? '',
    role,
  };
}
