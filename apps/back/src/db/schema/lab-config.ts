import { bigint, pgTable, text, timestamp } from 'drizzle-orm/pg-core';

/**
 * Singleton table — V1 has exactly one row. Phase 8 (multi-tenant SaaS)
 * promotes this to a per-tenant table.
 */
export const labConfig = pgTable('lab_config', {
  id: bigint('id', { mode: 'number' }).primaryKey().generatedByDefaultAsIdentity({
    name: 'lab_config_id_seq',
  }),
  legalName: text('legal_name').notNull(),
  cuit: text('cuit').notNull(),
  streetAddress: text('street_address').notNull(),
  city: text('city').notNull().default('Santa Fe'),
  province: text('province').notNull().default('Santa Fe'),
  phone: text('phone'),
  email: text('email'),
  signingProfessionalName: text('signing_professional_name').notNull(),
  signingProfessionalMp: text('signing_professional_mp').notNull(),
  signingSignaturePath: text('signing_signature_path'),
  /**
   * Public URL of the lab's logo image. Used by the front sidebar and
   * the PDF header. Optional — if null, the front falls back to a
   * generic placeholder and the PDF renders without a logo.
   */
  logoUrl: text('logo_url'),
  /**
   * Short display label shown in the sidebar below the logo. Optional —
   * if null the front falls back to legalName.
   */
  shortName: text('short_name'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export type LabConfig = typeof labConfig.$inferSelect;
export type NewLabConfig = typeof labConfig.$inferInsert;
