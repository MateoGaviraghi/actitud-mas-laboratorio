import { z } from 'zod';

import { uuidSchema } from './shared/primitives.js';

export const orderOriginSchema = z.enum(['ambulatorio', 'internacion', 'urgencia']);

export const orderCreateDraftSchema = z.object({
  patientId: uuidSchema,
  insurerId: uuidSchema,
  insuranceAffiliateNumber: z.string().trim().max(50).optional(),
  referringDoctorName: z.string().trim().max(200).optional(),
  referringDoctorMp: z.string().trim().max(50).optional(),
  diagnosis: z.string().trim().max(500).optional(),
  origin: orderOriginSchema,
  isUrgent: z.boolean().default(false),
  notes: z.string().trim().max(2000).optional(),
});

export const orderAddPracticesSchema = z.object({
  orderId: uuidSchema,
  lines: z
    .array(
      z.object({
        practiceId: uuidSchema,
        sortOrder: z.number().int().nonnegative().optional(),
      }),
    )
    .min(1),
});

export type OrderCreateDraftInput = z.infer<typeof orderCreateDraftSchema>;
export type OrderAddPracticesInput = z.infer<typeof orderAddPracticesSchema>;
