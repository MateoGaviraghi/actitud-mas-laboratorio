import { boolean, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

import { userRoleEnum } from './enums';

/**
 * Mirror of auth.users with project-level fields. The row is created via a
 * Supabase trigger when a user signs up. We never write to auth.users
 * directly from app code.
 */
export const user = pgTable('user', {
  id: uuid('id').primaryKey(), // matches auth.users.id
  email: text('email').notNull().unique(),
  displayName: text('display_name').notNull(),
  role: userRoleEnum('role').notNull(),
  matricula: text('matricula'), // bioquimico only
  active: boolean('active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export type User = typeof user.$inferSelect;
export type NewUser = typeof user.$inferInsert;
