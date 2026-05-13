import { TRPCError } from '@trpc/server';
import { and, eq, ilike } from 'drizzle-orm';
import { z } from 'zod';

import { practiceSearchSchema } from '@lab/shared/validators';

import { practice } from '@/db/schema/practice.js';
import { protectedProcedure, requireAction, router } from '@/trpc/init.js';

export const practicesRouter = router({
  search: protectedProcedure.input(practiceSearchSchema).query(async ({ ctx, input }) => {
    const conditions = [eq(practice.active, true)];
    if (input.section) {
      conditions.push(eq(practice.section, input.section));
    }
    if (input.query) {
      conditions.push(ilike(practice.name, `%${input.query}%`));
    }
    const rows = await ctx.db
      .select()
      .from(practice)
      .where(and(...conditions))
      .limit(input.limit);
    return rows;
  }),

  importCatalog: requireAction('user.manage')
    .input(z.object({ dryRun: z.boolean().default(true) }))
    .mutation(async () => {
      // Phase 1 — wires up scripts/parse-nbu.ts output → bulk insert.
      throw new TRPCError({ code: 'NOT_IMPLEMENTED', message: 'importCatalog: Phase 1' });
    }),
});
