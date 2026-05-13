import { z } from 'zod';

import { listCurrentUbForAllInsurers, listInsurers } from '@/db/queries/insurers';
import { protectedProcedure, router } from '@/trpc/init';

export const insurersRouter = router({
  list: protectedProcedure
    .input(z.object({ onlyActive: z.boolean().default(true) }).optional())
    .query(async ({ ctx, input }) => {
      return listInsurers(ctx.db, input?.onlyActive ?? true);
    }),

  listWithCurrentUb: protectedProcedure.query(async ({ ctx }) => {
    return listCurrentUbForAllInsurers(ctx.db);
  }),
});
