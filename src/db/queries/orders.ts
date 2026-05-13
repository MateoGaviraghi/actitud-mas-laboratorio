import { and, asc, desc, eq, gte, ilike, inArray, lte, or, sql } from 'drizzle-orm';

import type { Db } from '../client';
import { insurer } from '../schema/insurer';
import { type Order, order } from '../schema/order';
import { type OrderPractice, orderPractice } from '../schema/order-practice';
import { patient } from '../schema/patient';

export type OrderListItem = {
  id: number;
  protocolNumber: number;
  orderDate: Date;
  status: Order['status'];
  totalParticular: string;
  totalInsurer: string;
  patientFullName: string;
  patientDni: string;
  insurerName: string;
};

export type OrderFilters = {
  limit?: number | undefined;
  status?: Order['status'][] | undefined;
  insurerId?: number | undefined;
  dateFrom?: Date | undefined;
  dateTo?: Date | undefined;
  search?: string | undefined;
};

export async function listOrders(db: Db, filters: OrderFilters = {}): Promise<OrderListItem[]> {
  const limit = filters.limit ?? 100;
  const where = [];
  if (filters.status && filters.status.length > 0) {
    where.push(inArray(order.status, filters.status));
  }
  if (filters.insurerId) {
    where.push(eq(order.insurerId, filters.insurerId));
  }
  if (filters.dateFrom) {
    where.push(gte(order.orderDate, filters.dateFrom));
  }
  if (filters.dateTo) {
    where.push(lte(order.orderDate, filters.dateTo));
  }
  if (filters.search) {
    const like = `%${filters.search}%`;
    const orExpr = or(
      ilike(patient.lastName, like),
      ilike(patient.firstName, like),
      ilike(patient.dni, like),
      sql`CAST(${order.protocolNumber} AS TEXT) ILIKE ${like}`,
    );
    if (orExpr) where.push(orExpr);
  }

  const rows = await db
    .select({
      id: order.id,
      protocolNumber: order.protocolNumber,
      orderDate: order.orderDate,
      status: order.status,
      totalParticular: order.totalParticular,
      totalInsurer: order.totalInsurer,
      patientFirstName: patient.firstName,
      patientLastName: patient.lastName,
      patientDni: patient.dni,
      insurerName: insurer.name,
    })
    .from(order)
    .innerJoin(patient, eq(patient.id, order.patientId))
    .innerJoin(insurer, eq(insurer.id, order.insurerId))
    .where(where.length > 0 ? and(...where) : undefined)
    .orderBy(desc(order.orderDate))
    .limit(limit);

  return rows.map((r) => ({
    id: r.id,
    protocolNumber: r.protocolNumber,
    orderDate: r.orderDate,
    status: r.status,
    totalParticular: r.totalParticular,
    totalInsurer: r.totalInsurer,
    patientFullName: `${r.patientLastName}, ${r.patientFirstName}`,
    patientDni: r.patientDni,
    insurerName: r.insurerName,
  }));
}

export type OrderDetail = {
  order: Order;
  patient: {
    id: number;
    dni: string;
    firstName: string;
    lastName: string;
    birthDate: Date;
    sex: 'F' | 'M' | 'X' | null;
  };
  insurer: { id: number; code: string; name: string };
};

export async function getOrderById(db: Db, id: number): Promise<OrderDetail | undefined> {
  const [row] = await db
    .select({
      order,
      patient: {
        id: patient.id,
        dni: patient.dni,
        firstName: patient.firstName,
        lastName: patient.lastName,
        birthDate: patient.birthDate,
        sex: patient.sex,
      },
      insurer: { id: insurer.id, code: insurer.code, name: insurer.name },
    })
    .from(order)
    .innerJoin(patient, eq(patient.id, order.patientId))
    .innerJoin(insurer, eq(insurer.id, order.insurerId))
    .where(eq(order.id, id))
    .limit(1);

  return row;
}

export async function getOrderLines(db: Db, orderId: number): Promise<OrderPractice[]> {
  return db
    .select()
    .from(orderPractice)
    .where(eq(orderPractice.orderId, orderId))
    .orderBy(asc(orderPractice.sortOrder), asc(orderPractice.id));
}
