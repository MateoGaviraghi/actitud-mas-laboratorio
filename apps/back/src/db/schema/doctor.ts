import { sql } from 'drizzle-orm';
import { bigint, index, pgTable, text, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core';

import { user } from './user';

export const doctor = pgTable(
  'doctor',
  {
    id: bigint('id', { mode: 'number' }).primaryKey().generatedByDefaultAsIdentity({
      name: 'doctor_id_seq',
    }),
    firstName: text('first_name').notNull(),
    lastName: text('last_name').notNull(),
    matricula: text('matricula').notNull(),
    specialty: text('specialty'),
    phone: text('phone'),
    email: text('email'),
    notes: text('notes'),
    createdBy: uuid('created_by').references(() => user.id),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  (t) => ({
    matriculaActive: uniqueIndex('idx_doctor_matricula_active')
      .on(t.matricula)
      .where(sql`deleted_at IS NULL`),
    lastNameTrgm: index('idx_doctor_lastname_trgm').using('gin', sql`last_name gin_trgm_ops`),
  }),
);

export type Doctor = typeof doctor.$inferSelect;
export type NewDoctor = typeof doctor.$inferInsert;
