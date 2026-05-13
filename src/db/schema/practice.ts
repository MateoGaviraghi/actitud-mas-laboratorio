import {
  boolean,
  index,
  jsonb,
  numeric,
  pgTable,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';

/**
 * NBU practice catalog. Loaded from the parser output (one-shot) and edited
 * by admins when the lab adapts the standard to its workflow.
 *
 * `is_special_act` flags codes that drive billing surcharges:
 *   660001 = Acto Bioquímico (always, one per order)
 *   661200 = Urgencia
 *   662001 = ABC (Sobrecarga / Inhibición / Estímulo)
 *   662002, 662003 = Acto Bioquímico Administrativo
 */
export const practice = pgTable(
  'practice',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    nbuCode: text('nbu_code').notNull().unique(),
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
    sectionActiveIdx: index('practice_section_active_idx').on(t.section, t.active),
  }),
);

export type Practice = typeof practice.$inferSelect;
export type NewPractice = typeof practice.$inferInsert;
