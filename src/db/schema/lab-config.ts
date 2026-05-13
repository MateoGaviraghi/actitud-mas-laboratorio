import { pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

/**
 * Singleton table — V1 has exactly one row. Phase 8 (multi-tenant SaaS)
 * promotes this to a per-tenant table.
 */
export const labConfig = pgTable('lab_config', {
  id: uuid('id').primaryKey().defaultRandom(),
  legalName: text('legal_name').notNull(),
  cuit: text('cuit').notNull(),
  streetAddress: text('street_address').notNull(),
  city: text('city').notNull(),
  province: text('province').notNull(),
  phone: text('phone'),
  email: text('email'),
  signingProfessionalName: text('signing_professional_name').notNull(),
  signingProfessionalMp: text('signing_professional_mp').notNull(),
  signingSignaturePath: text('signing_signature_path'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export type LabConfig = typeof labConfig.$inferSelect;
export type NewLabConfig = typeof labConfig.$inferInsert;
