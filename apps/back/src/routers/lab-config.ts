import { labConfigUpdateSchema } from '@lab/shared/validators';

import { getLabConfig, updateLabConfig } from '@/db/queries/lab-config';
import { protectedProcedure, requireAction, router } from '@/trpc/init';

export const labConfigRouter = router({
  /**
   * Read the singleton lab_config. Available to all authenticated users —
   * the data shows on the PDF header and on /admin/config-lab.
   */
  get: protectedProcedure.query(async ({ ctx }) => {
    return getLabConfig(ctx.db);
  }),

  /**
   * Update the lab_config. Admin-only. The front pops a confirmation dialog
   * before calling — the change cascades into every subsequently emitted PDF.
   */
  update: requireAction('lab.update')
    .input(labConfigUpdateSchema)
    .mutation(async ({ ctx, input }) => {
      return updateLabConfig(ctx.db, {
        legalName: input.legalName,
        cuit: input.cuit,
        streetAddress: input.streetAddress,
        city: input.city,
        province: input.province,
        phone: input.phone || undefined,
        email: input.email || undefined,
        signingProfessionalName: input.signingProfessionalName,
        signingProfessionalMp: input.signingProfessionalMp,
        logoUrl: input.logoUrl || undefined,
        shortName: input.shortName || undefined,
      });
    }),
});
