import { TRPCError } from '@trpc/server';
import { z } from 'zod';

import {
  doctorCreateSchema,
  doctorSearchSchema,
  doctorUpdateSchema,
  idSchema,
} from '@lab/shared/validators';

import { can } from '@/auth/policies';
import {
  getDoctorByMatricula,
  insertDoctor,
  searchDoctors,
  softDeleteDoctor,
  updateDoctorById,
} from '@/db/queries/doctors';
import { protectedProcedure, router } from '@/trpc/init';

// We don't have specific roles for doctor.* yet; use 'patient.*' policies
// (recepcion + admin can write; admin can delete).
function ensureWrite(role: 'admin' | 'recepcion' | 'bioquimico') {
  if (!can(role, 'patient.create')) {
    throw new TRPCError({ code: 'FORBIDDEN', message: 'No autorizado' });
  }
}

export const doctorsRouter = router({
  search: protectedProcedure
    .input(doctorSearchSchema.partial({ query: true }))
    .query(async ({ ctx, input }) => {
      return searchDoctors(ctx.db, input.query ?? '', input.limit);
    }),

  list: protectedProcedure
    .input(z.object({ limit: z.number().int().min(1).max(200).default(50) }).optional())
    .query(async ({ ctx, input }) => {
      return searchDoctors(ctx.db, '', input?.limit ?? 50);
    }),

  create: protectedProcedure.input(doctorCreateSchema).mutation(async ({ ctx, input }) => {
    ensureWrite(ctx.session.role);
    const existing = await getDoctorByMatricula(ctx.db, input.matricula);
    if (existing) {
      throw new TRPCError({
        code: 'CONFLICT',
        message: `Ya existe un médico con matrícula ${input.matricula}`,
      });
    }
    return insertDoctor(ctx.db, {
      firstName: input.firstName,
      lastName: input.lastName,
      matricula: input.matricula,
      specialty: input.specialty,
      phone: input.phone,
      email: input.email,
      notes: input.notes,
      createdBy: ctx.session.userId,
    });
  }),

  update: protectedProcedure.input(doctorUpdateSchema).mutation(async ({ ctx, input }) => {
    ensureWrite(ctx.session.role);
    const row = await updateDoctorById(ctx.db, input.id, {
      firstName: input.firstName,
      lastName: input.lastName,
      matricula: input.matricula,
      specialty: input.specialty,
      phone: input.phone,
      email: input.email,
      notes: input.notes,
    });
    if (!row) throw new TRPCError({ code: 'NOT_FOUND', message: 'Médico no encontrado' });
    return row;
  }),

  delete: protectedProcedure.input(z.object({ id: idSchema })).mutation(async ({ ctx, input }) => {
    if (ctx.session.role !== 'admin') {
      throw new TRPCError({ code: 'FORBIDDEN', message: 'Solo admin puede eliminar' });
    }
    await softDeleteDoctor(ctx.db, input.id);
    return { ok: true };
  }),
});
