import { z } from 'zod';

import { idSchema, orderOriginSchema } from './shared/primitives.js';

export const orderCreateSchema = z.object({
  patientId: idSchema,
  insurerId: idSchema,
  insuranceAffiliateNumber: z.string().trim().max(50).optional(),
  referringDoctorId: idSchema.optional(),
  referringDoctorName: z.string().trim().max(200).optional(),
  referringDoctorMp: z.string().trim().max(50).optional(),
  diagnosis: z.string().trim().max(500).optional(),
  origin: orderOriginSchema,
  isUrgent: z.boolean().default(false),
  notes: z.string().trim().max(2000).optional(),
  practiceIds: z.array(idSchema).default([]),
});

// Legacy aliases for any pre-existing call sites.
export const orderCreateDraftSchema = orderCreateSchema;
export const orderAddPracticesSchema = z.object({
  orderId: idSchema,
  lines: z
    .array(
      z.object({
        practiceId: idSchema,
        sortOrder: z.number().int().nonnegative().optional(),
      }),
    )
    .min(1),
});

export type OrderCreateInput = z.infer<typeof orderCreateSchema>;
export type OrderCreateDraftInput = z.infer<typeof orderCreateDraftSchema>;
export type OrderAddPracticesInput = z.infer<typeof orderAddPracticesSchema>;
