import { sql } from 'drizzle-orm';
import {
  boolean,
  index,
  integer,
  numeric,
  pgTable,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';

import { orderOriginEnum, orderStatusEnum } from './enums';
import { insurer } from './insurer';
import { patient } from './patient';
import { user } from './user';

/**
 * Order header (a.k.a. "Protocolo"). The protocol number is allocated from a
 * Postgres sequence — never compute MAX()+1 in app code (see docs/10-MEMORY.md).
 */
export const order = pgTable(
  'order',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    protocolNumber: integer('protocol_number')
      .notNull()
      .unique()
      .default(sql`nextval('seq_protocol_number')`),
    patientId: uuid('patient_id')
      .notNull()
      .references(() => patient.id, { onDelete: 'restrict' }),
    insurerId: uuid('insurer_id')
      .notNull()
      .references(() => insurer.id, { onDelete: 'restrict' }),
    insuranceAffiliateNumber: text('insurance_affiliate_number'),
    referringDoctorName: text('referring_doctor_name'),
    referringDoctorMp: text('referring_doctor_mp'),
    diagnosis: text('diagnosis'),
    origin: orderOriginEnum('origin').notNull(),
    orderDate: timestamp('order_date', { withTimezone: true }).notNull().defaultNow(),
    status: orderStatusEnum('status').notNull().default('borrador'),
    isUrgent: boolean('is_urgent').notNull().default(false),
    notes: text('notes'),
    totalParticular: numeric('total_particular', { precision: 12, scale: 2 })
      .notNull()
      .default('0.00'),
    totalInsurer: numeric('total_insurer', { precision: 12, scale: 2 }).notNull().default('0.00'),
    totalPatientCopay: numeric('total_patient_copay', { precision: 12, scale: 2 })
      .notNull()
      .default('0.00'),
    ubValueUsed: numeric('ub_value_used', { precision: 12, scale: 2 }),
    pdfReportPath: text('pdf_report_path'),
    pdfReportIssuedAt: timestamp('pdf_report_issued_at', { withTimezone: true }),
    pdfReportSignedBy: uuid('pdf_report_signed_by').references(() => user.id, {
      onDelete: 'set null',
    }),
    createdBy: uuid('created_by').references(() => user.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    patientDateIdx: index('order_patient_date_idx').on(t.patientId, t.orderDate),
    statusDateIdx: index('order_status_date_idx').on(t.status, t.orderDate),
  }),
);

export type Order = typeof order.$inferSelect;
export type NewOrder = typeof order.$inferInsert;
