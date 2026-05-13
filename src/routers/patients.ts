import { patientCreateSchema, patientSearchSchema } from '@lab/shared/validators';

import { findPatientByDni } from '@/db/queries/patients.js';
import { publicProcedure, requireAction, router } from '@/trpc/init.js';

export const patientsRouter = router({
  search: publicProcedure.input(patientSearchSchema).query(async ({ ctx, input }) => {
    // DNI exact match is the primary lookup; trigram name search comes later.
    const byDni = await findPatientByDni(ctx.db, input.query);
    return byDni ? [byDni] : [];
  }),

  create: requireAction('patient.create')
    .input(patientCreateSchema)
    .mutation(async ({ input }) => {
      // TODO: implement insert. Stubbed until full schema lands.
      return { id: 'stub', ...input };
    }),
});
