import { cache } from 'react';

import { getSessionToken } from '@/lib/auth/session';
import { getTrpc } from '@/lib/trpc';

/**
 * Server-side tRPC client, scoped per-request. Forwards the Supabase JWT
 * from cookies as the Authorization header so RLS + role checks on the
 * back apply correctly.
 */
export const getServerTrpc = cache(async () => {
  const token = await getSessionToken();
  return getTrpc(token);
});
