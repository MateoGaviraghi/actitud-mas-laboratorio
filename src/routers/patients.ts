import { TRPCError } from '@trpc/server';
import { z } from 'zod';

import {
  idSchema,
  patientCreateSchema,
  patientSearchSchema,
  patientUpdateSchema,
} from '@lab/shared/validators';

import {
  getPatientByDni,
  getPatientById,
  insertPatient,
  searchPatients,
  updatePatientById,
} from '@/db/queries/patients';
import { protectedProcedure, requireAction, router } from '@/trpc/init';

function birthDateFromInput(s: string): Date {
  // s is YYYY-MM-DD; build a naive UTC date for the DATE column.
  return new Date(`${s}T00:00:00Z`);
}

export const patientsRouter = router({
  search: protectedProcedure
    .input(patientSearchSchema.partial({ query: true }))
    .query(async ({ ctx, input }) => {
      return searchPatients(ctx.db, input.query ?? '', input.limit);
    }),

  list: protectedProcedure
    .input(z.object({ limit: z.number().int().min(1).max(200).default(50) }).optional())
    .query(async ({ ctx, input }) => {
      return searchPatients(ctx.db, '', input?.limit ?? 50);
    }),

  byId: protectedProcedure.input(z.object({ id: idSchema })).query(async ({ ctx, input }) => {
    const row = await getPatientById(ctx.db, input.id);
    if (!row) throw new TRPCError({ code: 'NOT_FOUND', message: 'Paciente no encontrado' });
    return row;
  }),

  create: requireAction('patient.create')
    .input(patientCreateSchema)
    .mutation(async ({ ctx, input }) => {
      const existing = await getPatientByDni(ctx.db, input.dni);
      if (existing) {
        throw new TRPCError({
          code: 'CONFLICT',
          message: `Ya existe un paciente con DNI ${input.dni}`,
        });
      }
      return insertPatient(ctx.db, {
        dni: input.dni,
        firstName: input.firstName,
        lastName: input.lastName,
        sex: input.sex,
        birthDate: birthDateFromInput(input.birthDate),
        phone: input.phone,
        email: input.email,
        streetAddress: input.streetAddress,
        city: input.city,
        notes: input.notes,
        createdBy: ctx.session.userId,
      });
    }),

  update: requireAction('patient.update')
    .input(patientUpdateSchema)
    .mutation(async ({ ctx, input }) => {
      const row = await updatePatientById(ctx.db, input.id, {
        dni: input.dni,
        firstName: input.firstName,
        lastName: input.lastName,
        sex: input.sex,
        birthDate: birthDateFromInput(input.birthDate),
        phone: input.phone,
        email: input.email,
        streetAddress: input.streetAddress,
        city: input.city,
        notes: input.notes,
      });
      if (!row) throw new TRPCError({ code: 'NOT_FOUND', message: 'Paciente no encontrado' });
      return row;
    }),
});
