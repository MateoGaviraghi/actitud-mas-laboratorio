import { numeric, pgEnum, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

import { orderPractice } from './order-practice';
import { user } from './user';

export const resultFlagEnum = pgEnum('result_flag', [
  'normal',
  'low',
  'high',
  'critical_low',
  'critical_high',
]);

export const result = pgTable('result', {
  id: uuid('id').primaryKey().defaultRandom(),
  orderPracticeId: uuid('order_practice_id')
    .notNull()
    .unique()
    .references(() => orderPractice.id, { onDelete: 'cascade' }),
  valueNumeric: numeric('value_numeric', { precision: 20, scale: 6 }),
  valueText: text('value_text'),
  unit: text('unit'),
  referenceRangeLow: numeric('reference_range_low', { precision: 20, scale: 6 }),
  referenceRangeHigh: numeric('reference_range_high', { precision: 20, scale: 6 }),
  flag: resultFlagEnum('flag'),
  methodology: text('methodology'),
  notes: text('notes'),
  enteredBy: uuid('entered_by').references(() => user.id, { onDelete: 'set null' }),
  enteredAt: timestamp('entered_at', { withTimezone: true }).notNull().defaultNow(),
  reviewedBy: uuid('reviewed_by').references(() => user.id, { onDelete: 'set null' }),
  reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
});

export type Result = typeof result.$inferSelect;
export type NewResult = typeof result.$inferInsert;
