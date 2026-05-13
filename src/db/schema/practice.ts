import { sql } from 'drizzle-orm';
import {
  bigint,
  boolean,
  index,
  jsonb,
  numeric,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export const practice = pgTable(
  'practice',
  {
    id: bigint('id', { mode: 'number' }).primaryKey().generatedByDefaultAsIdentity({
      name: 'practice_id_seq',
    }),
    nbuCode: text('nbu_code').notNull(),
    name: text('name').notNull(),
    shortName: text('short_name'),
    category: text('category'),
    section: text('section'),
    units: numeric('units', { precision: 8, scale: 2 }).notNull(),
    requiresAuthorization: boolean('requires_authorization').notNull().default(false),
    referenceValueTemplate: jsonb('reference_value_template'),
    isSpecialAct: boolean('is_special_act').notNull().default(false),
    active: boolean('active').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    nbuCodeIdx: uniqueIndex('idx_practice_nbucode').on(t.nbuCode),
    sectionActiveIdx: index('idx_practice_active_section').on(t.active, t.section),
    nameTrgmIdx: index('idx_practice_name_trgm').using('gin', sql`name gin_trgm_ops`),
  }),
);

export type Practice = typeof practice.$inferSelect;
export type NewPractice = typeof practice.$inferInsert;
