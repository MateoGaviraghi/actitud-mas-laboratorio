import { pgEnum } from 'drizzle-orm/pg-core';

export const patientSexEnum = pgEnum('patient_sex', ['F', 'M', 'X']);

export const userRoleEnum = pgEnum('user_role', ['admin', 'recepcion', 'bioquimico']);

export const orderStatusEnum = pgEnum('order_status', [
  'borrador',
  'confirmada',
  'en_proceso',
  'resultados_cargados',
  'emitida',
  'entregada',
  'anulada',
]);

export const orderOriginEnum = pgEnum('order_origin', ['ambulatorio', 'internacion', 'urgencia']);
