import { TRPCError } from '@trpc/server';
import { z } from 'zod';

import {
  idSchema,
  insurerCreateSchema,
  insurerDeactivateSchema,
  insurerUpdateSchema,
  ubValueSetSchema,
} from '@lab/shared/validators';

import {
  getInsurerByCode,
  getInsurerById,
  insertInsurer,
  listCurrentUbForAllInsurers,
  listInsurers,
  listUbValuesByInsurer,
  setInsurerActive,
  setUbValue,
  updateInsurerById,
} from '@/db/queries/insurers';
import { protectedProcedure, requireAction, router } from '@/trpc/init';

export const insurersRouter = router({
  list: protectedProcedure
    .input(z.object({ onlyActive: z.boolean().default(true) }).optional())
    .query(async ({ ctx, input }) => {
      return listInsurers(ctx.db, input?.onlyActive ?? true);
    }),

  listWithCurrentUb: protectedProcedure.query(async ({ ctx }) => {
    return listCurrentUbForAllInsurers(ctx.db);
  }),

  byId: protectedProcedure.input(z.object({ id: idSchema })).query(async ({ ctx, input }) => {
    const row = await getInsurerById(ctx.db, input.id);
    if (!row) throw new TRPCError({ code: 'NOT_FOUND', message: 'Obra social no encontrada' });
    return row;
  }),

  ubHistory: protectedProcedure
    .input(z.object({ insurerId: idSchema }))
    .query(async ({ ctx, input }) => {
      const rows = await listUbValuesByInsurer(ctx.db, input.insurerId);
      return rows.map((r) => ({
        id: r.id,
        value: r.value,
        validFrom: r.validFrom.toISOString().slice(0, 10),
        validTo: r.validTo ? r.validTo.toISOString().slice(0, 10) : null,
        notes: r.notes,
        createdAt: r.createdAt.toISOString(),
      }));
    }),

  create: requireAction('insurer.manage')
    .input(insurerCreateSchema)
    .mutation(async ({ ctx, input }) => {
      const existing = await getInsurerByCode(ctx.db, input.code);
      if (existing) {
        throw new TRPCError({
          code: 'CONFLICT',
          message: `Ya existe una obra social con código ${input.code}`,
        });
      }
      return insertInsurer(ctx.db, {
        code: input.code,
        name: input.name,
        requiresAuthorization: input.requiresAuthorization,
      });
    }),

  update: requireAction('insurer.manage')
    .input(insurerUpdateSchema)
    .mutation(async ({ ctx, input }) => {
      const row = await updateInsurerById(ctx.db, input.id, {
        name: input.name,
        requiresAuthorization: input.requiresAuthorization,
      });
      if (!row) throw new TRPCError({ code: 'NOT_FOUND', message: 'Obra social no encontrada' });
      return row;
    }),

  setActive: requireAction('insurer.manage')
    .input(insurerDeactivateSchema)
    .mutation(async ({ ctx, input }) => {
      const row = await setInsurerActive(ctx.db, input.id, input.active);
      if (!row) throw new TRPCError({ code: 'NOT_FOUND', message: 'Obra social no encontrada' });
      return row;
    }),

  setUbValue: requireAction('ub.update')
    .input(ubValueSetSchema)
    .mutation(async ({ ctx, input }) => {
      const row = await setUbValue(ctx.db, {
        insurerId: input.insurerId,
        value: input.value,
        validFrom: new Date(`${input.validFrom}T00:00:00Z`),
        notes: input.notes,
        createdBy: ctx.session.userId,
      });
      return {
        id: row.id,
        insurerId: row.insurerId,
        value: row.value,
        validFrom: row.validFrom.toISOString().slice(0, 10),
        validTo: row.validTo ? row.validTo.toISOString().slice(0, 10) : null,
      };
    }),
});
