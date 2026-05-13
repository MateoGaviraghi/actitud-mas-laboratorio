import { TRPCError } from '@trpc/server';
import { z } from 'zod';

import { idSchema } from '@lab/shared/validators';

import { requireAction, router } from '@/trpc/init.js';

export const reportsRouter = router({
  preview: requireAction('report.emit')
    .input(z.object({ orderId: idSchema }))
    .mutation(async () => {
      throw new TRPCError({ code: 'NOT_IMPLEMENTED', message: 'preview: Phase 1' });
    }),

  emit: requireAction('report.emit')
    .input(z.object({ orderId: idSchema }))
    .mutation(async () => {
      throw new TRPCError({ code: 'NOT_IMPLEMENTED', message: 'emit: Phase 1' });
    }),

  signedUrl: requireAction('report.emit')
    .input(
      z.object({
        orderId: idSchema,
        ttlSeconds: z.number().int().min(60).max(86_400).default(900),
      }),
    )
    .query(async () => {
      throw new TRPCError({ code: 'NOT_IMPLEMENTED', message: 'signedUrl: Phase 1' });
    }),
});
