import { TRPCError } from '@trpc/server';
import { z } from 'zod';

import { requireAction, router } from '@/trpc/init.js';

export const reportsRouter = router({
  // Phase 1 — generates a PDF for preview without persisting.
  preview: requireAction('report.emit')
    .input(z.object({ orderId: z.string().uuid() }))
    .mutation(async () => {
      throw new TRPCError({ code: 'NOT_IMPLEMENTED', message: 'preview: Phase 1' });
    }),

  // Phase 1 — signs, emits, uploads, and locks the order.
  emit: requireAction('report.emit')
    .input(z.object({ orderId: z.string().uuid() }))
    .mutation(async () => {
      throw new TRPCError({ code: 'NOT_IMPLEMENTED', message: 'emit: Phase 1' });
    }),

  signedUrl: requireAction('report.emit')
    .input(
      z.object({
        orderId: z.string().uuid(),
        ttlSeconds: z.number().int().min(60).max(86_400).default(900),
      }),
    )
    .query(async () => {
      throw new TRPCError({ code: 'NOT_IMPLEMENTED', message: 'signedUrl: Phase 1' });
    }),
});
