import { boolean, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

export const insurer = pgTable('insurer', {
  id: uuid('id').primaryKey().defaultRandom(),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  requiresAuthorization: boolean('requires_authorization').notNull().default(false),
  active: boolean('active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export type Insurer = typeof insurer.$inferSelect;
export type NewInsurer = typeof insurer.$inferInsert;
