import type { z } from 'zod';
import type {
  orderStatusSchema,
  sexSchema,
  userRoleSchema,
} from '../validators/shared/primitives.js';

export type OrderStatus = z.infer<typeof orderStatusSchema>;
export type UserRole = z.infer<typeof userRoleSchema>;
export type Sex = z.infer<typeof sexSchema>;

export type ActionResult<T> =
  | { ok: true; data: T }
  | {
      ok: false;
      error: {
        code: 'unauthorized' | 'forbidden' | 'validation' | 'not_found' | 'conflict' | 'internal';
        message: string;
        fieldErrors?: Record<string, string[]>;
      };
    };
