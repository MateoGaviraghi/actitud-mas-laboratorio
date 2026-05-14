import { z } from 'zod';

import { idSchema, isoDateSchema, moneyStringSchema } from './shared/primitives.js';

export const insurerCreateSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2)
    .max(40)
    .regex(/^[A-Z0-9_]+$/, 'Código inválido (solo MAYÚSCULAS, números, _)'),
  name: z.string().trim().min(2).max(200),
  requiresAuthorization: z.boolean().default(true),
});

export const insurerUpdateSchema = insurerCreateSchema
  .omit({ code: true })
  .extend({ id: idSchema });

export const insurerDeactivateSchema = z.object({
  id: idSchema,
  active: z.boolean(),
});

export const ubValueSetSchema = z.object({
  insurerId: idSchema,
  value: moneyStringSchema,
  validFrom: isoDateSchema,
  notes: z.string().trim().max(500).optional(),
});

export type InsurerCreateInput = z.infer<typeof insurerCreateSchema>;
export type InsurerUpdateInput = z.infer<typeof insurerUpdateSchema>;
export type InsurerDeactivateInput = z.infer<typeof insurerDeactivateSchema>;
export type UbValueSetInput = z.infer<typeof ubValueSetSchema>;
