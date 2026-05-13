import { z } from 'zod';

export const dniSchema = z
  .string()
  .trim()
  .regex(/^\d{7,9}$/, 'DNI debe tener entre 7 y 9 dígitos numéricos');

export const moneyStringSchema = z
  .string()
  .regex(/^-?\d+(\.\d{1,2})?$/, 'Monto inválido. Use formato decimal con punto.');

export const isoDateSchema = z.string().datetime({ offset: true });

export const uuidSchema = z.string().uuid();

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

export const userRoleSchema = z.enum(['admin', 'recepcion', 'bioquimico']);

export type OrderStatus = z.infer<typeof orderStatusSchema>;
export type UserRole = z.infer<typeof userRoleSchema>;
export type Sex = z.infer<typeof sexSchema>;
