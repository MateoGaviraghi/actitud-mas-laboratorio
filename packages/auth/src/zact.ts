import type { z } from 'zod';

import { type Action, ForbiddenError, UnauthorizedError, requireRole } from './policies.js';
import type { Session, SessionResolver } from './session.js';

export type ActionResult<T> =
  | { ok: true; data: T }
  | {
      ok: false;
      error: {
        code: 'unauthorized' | 'forbidden' | 'validation' | 'not_found' | 'conflict' | 'internal';
        message: string;
        fieldErrors?: Record<string, string[]>;
      };
    };

export type ZactConfig<TInput, TOutput> = {
  schema: z.ZodType<TInput>;
  action: Action;
  resolver: SessionResolver;
  handler: (input: TInput, session: Session) => Promise<TOutput>;
};

export function zact<TInput, TOutput>(
  config: ZactConfig<TInput, TOutput>,
): (raw: unknown) => Promise<ActionResult<TOutput>> {
  return async (raw) => {
    const parsed = config.schema.safeParse(raw);
    if (!parsed.success) {
      return {
        ok: false,
        error: {
          code: 'validation',
          message: 'Datos inválidos',
          fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
        },
      };
    }

    const session = await config.resolver();
    if (!session) {
      return { ok: false, error: { code: 'unauthorized', message: 'No autenticado' } };
    }

    try {
      requireRole(session.role, config.action);
      const data = await config.handler(parsed.data, session);
      return { ok: true, data };
    } catch (err) {
      if (err instanceof ForbiddenError) {
        return { ok: false, error: { code: 'forbidden', message: err.message } };
      }
      if (err instanceof UnauthorizedError) {
        return { ok: false, error: { code: 'unauthorized', message: err.message } };
      }
      throw err;
    }
  };
}
