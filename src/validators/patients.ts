import { z } from 'zod';

import { dniSchema, idSchema, sexSchema } from './shared/primitives.js';

export const patientCreateSchema = z.object({
  dni: dniSchema,
  firstName: z.string().trim().min(1).max(100),
  lastName: z.string().trim().min(1).max(100),
  sex: sexSchema.optional(),
  birthDate: z.string().date(),
  phone: z.string().trim().max(30).optional(),
  email: z.string().email().optional(),
  streetAddress: z.string().trim().max(200).optional(),
  city: z.string().trim().max(100).optional(),
  notes: z.string().trim().max(2000).optional(),
});

export const patientUpdateSchema = patientCreateSchema.extend({
  id: idSchema,
});

export const patientSearchSchema = z.object({
  query: z.string().trim().max(100).optional(),
  limit: z.number().int().min(1).max(50).default(20),
});

export type PatientCreateInput = z.infer<typeof patientCreateSchema>;
export type PatientUpdateInput = z.infer<typeof patientUpdateSchema>;
export type PatientSearchInput = z.infer<typeof patientSearchSchema>;
