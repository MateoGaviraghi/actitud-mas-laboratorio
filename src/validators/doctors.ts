import { z } from 'zod';

import { idSchema } from './shared/primitives.js';

export const doctorCreateSchema = z.object({
  firstName: z.string().trim().min(1).max(100),
  lastName: z.string().trim().min(1).max(100),
  matricula: z.string().trim().min(1).max(50),
  specialty: z.string().trim().max(100).optional(),
  phone: z.string().trim().max(30).optional(),
  email: z.string().email().optional(),
  notes: z.string().trim().max(2000).optional(),
});

export const doctorUpdateSchema = doctorCreateSchema.extend({
  id: idSchema,
});

export const doctorSearchSchema = z.object({
  query: z.string().trim().max(100).optional(),
  limit: z.number().int().min(1).max(50).default(20),
});

export type DoctorCreateInput = z.infer<typeof doctorCreateSchema>;
export type DoctorUpdateInput = z.infer<typeof doctorUpdateSchema>;
export type DoctorSearchInput = z.infer<typeof doctorSearchSchema>;
