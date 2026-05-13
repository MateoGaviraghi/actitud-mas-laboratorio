import type { Context as HonoContext } from 'hono';

import { UnauthorizedError } from '@/auth/policies.js';
import type { Session } from '@/auth/session.js';
import { verifyAuthHeader } from '@/auth/verify.js';
import { getDb } from '@/db/client.js';

export type TrpcContext = {
  db: ReturnType<typeof getDb>;
  /**
   * Session is undefined for public procedures. Use `protectedProcedure` to
   * guarantee a session in your handler.
   */
  session: Session | undefined;
};

export async function createContext({ c }: { c: HonoContext }): Promise<TrpcContext> {
  let session: Session | undefined;
  const authHeader = c.req.header('Authorization');
  if (authHeader) {
    try {
      session = await verifyAuthHeader(authHeader);
    } catch (err) {
      if (!(err instanceof UnauthorizedError)) throw err;
      // Leave session undefined; protected procedures will reject.
    }
  }
  return {
    db: getDb(),
    session,
  };
}
