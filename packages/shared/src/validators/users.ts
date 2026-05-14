import { z } from 'zod';

import { userRoleSchema, uuidSchema } from './shared/primitives.js';

export const userInviteSchema = z.object({
  email: z.string().trim().email().max(120),
  role: userRoleSchema,
  displayName: z.string().trim().min(2).max(120).optional(),
  matricula: z.string().trim().max(50).optional(),
});

export const userSetRoleSchema = z.object({
  userId: uuidSchema,
  role: userRoleSchema,
});

export const userSetActiveSchema = z.object({
  userId: uuidSchema,
  active: z.boolean(),
});

export type UserInviteInput = z.infer<typeof userInviteSchema>;
export type UserSetRoleInput = z.infer<typeof userSetRoleSchema>;
export type UserSetActiveInput = z.infer<typeof userSetActiveSchema>;
