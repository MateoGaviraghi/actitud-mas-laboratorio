import { TRPCError, initTRPC } from '@trpc/server';
import type { ZodError } from 'zod';

import { type Action, can } from '@/auth/policies.js';

import type { TrpcContext } from './context.js';

const t = initTRPC.context<TrpcContext>().create({
  errorFormatter({ shape, error }) {
    return {
      ...shape,
      data: {
        ...shape.data,
        zodError:
          error.code === 'BAD_REQUEST' && error.cause
            ? (error.cause as ZodError).flatten().fieldErrors
            : null,
      },
    };
  },
});

export const router = t.router;
export const publicProcedure = t.procedure;

export const protectedProcedure = t.procedure.use(({ ctx, next }) => {
  if (!ctx.session) {
    throw new TRPCError({ code: 'UNAUTHORIZED', message: 'No autenticado' });
  }
  return next({ ctx: { ...ctx, session: ctx.session } });
});

export function requireAction(action: Action) {
  return protectedProcedure.use(({ ctx, next }) => {
    if (!can(ctx.session.role, action)) {
      throw new TRPCError({
        code: 'FORBIDDEN',
        message: `Rol ${ctx.session.role} no autorizado para ${action}`,
      });
    }
    return next();
  });
}
