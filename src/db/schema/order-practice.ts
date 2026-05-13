import {
  boolean,
  integer,
  numeric,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';

import { order } from './order';
import { practice } from './practice';

export const authStatusEnum = pgEnum('authorization_status', [
  'no_aplica',
  'pendiente',
  'autorizada',
  'rechazada',
]);

/**
 * Line item on an order. Snapshot fields (`*_snapshot`) freeze NBU state at
 * order time so historical orders reprice identically forever — even after
 * the NBU catalog updates.
 */
export const orderPractice = pgTable('order_practice', {
  id: uuid('id').primaryKey().defaultRandom(),
  orderId: uuid('order_id')
    .notNull()
    .references(() => order.id, { onDelete: 'cascade' }),
  practiceId: uuid('practice_id')
    .notNull()
    .references(() => practice.id, { onDelete: 'restrict' }),

  // Snapshot fields — DO NOT update after order is no longer borrador.
  nbuCodeSnapshot: text('nbu_code_snapshot').notNull(),
  nameSnapshot: text('name_snapshot').notNull(),
  unitsSnapshot: numeric('units_snapshot', { precision: 8, scale: 2 }).notNull(),
  ubValueSnapshot: numeric('ub_value_snapshot', { precision: 12, scale: 2 }).notNull(),

  priceParticular: numeric('price_particular', { precision: 12, scale: 2 }).notNull(),
  priceInsurer: numeric('price_insurer', { precision: 12, scale: 2 }).notNull(),
  patientCopay: numeric('patient_copay', { precision: 12, scale: 2 }).notNull().default('0.00'),

  authorizationStatus: authStatusEnum('authorization_status').notNull().default('no_aplica'),
  authorizationCode: text('authorization_code'),
  includeInReport: boolean('include_in_report').notNull().default(true),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export type OrderPractice = typeof orderPractice.$inferSelect;
export type NewOrderPractice = typeof orderPractice.$inferInsert;
