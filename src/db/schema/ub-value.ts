import { sql } from 'drizzle-orm';
import {
  date,
  index,
  numeric,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

import { insurer } from './insurer';
import { user } from './user';

/**
 * Time-ranged UB (Unidad Bioquímica) values per insurer.
 *
 * Argentine inflation makes the UB value a moving target. Historical orders
 * must price against the UB at order_date, not the current value. The schema
 * enforces "at most one open row per insurer" via a partial unique index.
 *
 * Pricing lookup: WHERE insurer_id = ? AND valid_from <= order_date AND
 * (valid_to IS NULL OR valid_to > order_date).
 */
export const ubValue = pgTable(
  'ub_value',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    insurerId: uuid('insurer_id')
      .notNull()
      .references(() => insurer.id, { onDelete: 'restrict' }),
    validFrom: date('valid_from', { mode: 'date' }).notNull(),
    validTo: date('valid_to', { mode: 'date' }),
    value: numeric('value', { precision: 12, scale: 2 }).notNull(),
    notes: text('notes'),
    createdBy: uuid('created_by').references(() => user.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    insurerLookupIdx: index('ub_value_insurer_from_idx').on(t.insurerId, t.validFrom),
    insurerOpenRowIdx: uniqueIndex('ub_value_insurer_open_idx')
      .on(t.insurerId)
      .where(sql`valid_to IS NULL`),
  }),
);

export type UbValue = typeof ubValue.$inferSelect;
export type NewUbValue = typeof ubValue.$inferInsert;
