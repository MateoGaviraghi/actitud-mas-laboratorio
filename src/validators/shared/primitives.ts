import { z } from 'zod';

export const dniSchema = z
  .string()
  .trim()
  .regex(/^\d{7,9}$/, 'DNI debe tener entre 7 y 9 dígitos numéricos');

export const moneyStringSchema = z
  .string()
  .regex(/^-?\d+(\.\d{1,2})?$/, 'Monto inválido. Use formato decimal con punto.');

export const isoDateSchema = z.string().datetime({ offset: true });

/**
 * UUID — used for user.id (mirrors auth.users.id from Supabase).
 */
export const uuidSchema = z.string().uuid();

/**
 * Numeric ID — used for every project-side table PK (patient, insurer,
 * order, practice, etc.). Mirrors bigserial in Postgres. JSON wire transport
 * uses number for IDs ≤ 2^53, which is fine at our scale.
 */
export const idSchema = z.number().int().positive();

export const sexSchema = z.enum(['F', 'M', 'X']);

export const orderStatusSchema = z.enum([
  'borrador',
  'confirmada',
  'en_proceso',
  'resultados_cargados',
  'emitida',
  'entregada',
  'anulada',
]);

export const orderOriginSchema = z.enum(['ambulatorio', 'internacion', 'urgencia']);

export const userRoleSchema = z.enum(['admin', 'recepcion', 'bioquimico']);
