import { TRPCError } from '@trpc/server';
import { z } from 'zod';

import { practiceSearchSchema } from '@lab/shared/validators';

import { getPracticesByIds, searchPractices } from '@/db/queries/practices';
import { protectedProcedure, requireAction, router } from '@/trpc/init';

export const practicesRouter = router({
  search: protectedProcedure
    .input(practiceSearchSchema.partial({ query: true }))
    .query(async ({ ctx, input }) => {
      return searchPractices(ctx.db, input.query ?? '', input.limit, input.section);
    }),

  list: protectedProcedure
    .input(z.object({ limit: z.number().int().min(1).max(500).default(200) }).optional())
    .query(async ({ ctx, input }) => {
      return searchPractices(ctx.db, '', input?.limit ?? 200);
    }),

  byIds: protectedProcedure
    .input(z.object({ ids: z.array(z.number().int().positive()).min(1) }))
    .query(async ({ ctx, input }) => {
      return getPracticesByIds(ctx.db, input.ids);
    }),

  importCatalog: requireAction('user.manage')
    .input(z.object({ dryRun: z.boolean().default(true) }))
    .mutation(async () => {
      throw new TRPCError({ code: 'NOT_IMPLEMENTED', message: 'importCatalog: Phase 2' });
    }),
});
