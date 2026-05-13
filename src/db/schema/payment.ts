import { numeric, pgEnum, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

import { order } from './order';
import { user } from './user';

export const paymentMethodEnum = pgEnum('payment_method', [
  'efectivo',
  'debito',
  'credito',
  'transferencia',
  'mp',
  'cuenta_corriente',
]);

export const payment = pgTable('payment', {
  id: uuid('id').primaryKey().defaultRandom(),
  orderId: uuid('order_id')
    .notNull()
    .references(() => order.id, { onDelete: 'restrict' }),
  method: paymentMethodEnum('method').notNull(),
  amount: numeric('amount', { precision: 12, scale: 2 }).notNull(),
  reference: text('reference'),
  createdBy: uuid('created_by').references(() => user.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export type Payment = typeof payment.$inferSelect;
export type NewPayment = typeof payment.$inferInsert;
