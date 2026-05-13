import { sql } from 'drizzle-orm';
import { index, pgTable, text, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core';

import { sexEnum } from './enums.js';

export const patient = pgTable(
  'patient',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    dni: text('dni').notNull(),
    firstName: text('first_name').notNull(),
    lastName: text('last_name').notNull(),
    sex: sexEnum('sex').notNull(),
    birthDate: timestamp('birth_date', { withTimezone: false, mode: 'date' }).notNull(),
    phone: text('phone'),
    email: text('email'),
    streetAddress: text('street_address'),
    city: text('city'),
    notes: text('notes'),
    createdBy: uuid('created_by'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  (t) => ({
    dniUniqueActive: uniqueIndex('patient_dni_active_idx').on(t.dni).where(sql`deleted_at IS NULL`),
    lastNameIdx: index('patient_last_name_idx').on(t.lastName),
    emailIdx: index('patient_email_idx').on(t.email),
  }),
);

export type Patient = typeof patient.$inferSelect;
export type NewPatient = typeof patient.$inferInsert;
