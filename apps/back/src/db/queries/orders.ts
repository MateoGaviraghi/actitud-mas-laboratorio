import { and, asc, desc, eq, gte, ilike, inArray, lte, or, sql } from 'drizzle-orm';

import { type PriceablePractice, calculateOrderPricing } from '@/domain/pricing';

import type { Db } from '../client';
import { insurer } from '../schema/insurer';
import { type Order, order } from '../schema/order';
import { type OrderPractice, orderPractice } from '../schema/order-practice';
import { patient } from '../schema/patient';
import { practice } from '../schema/practice';
import { resolveUbValueByCode } from './insurers';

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

/**
 * Create a draft order with its practice lines in a single transaction.
 * Resolves UB values, hydrates practices from the catalog, calls the pricing
 * engine, and snapshots everything onto `order_practice`.
 */
export async function createDraftOrder(
  db: Db,
  params: {
    patientId: number;
    insurerId: number;
    insurerCode: string;
    insuranceAffiliateNumber?: string | undefined;
    referringDoctorId?: number | undefined;
    referringDoctorName?: string | undefined;
    referringDoctorMp?: string | undefined;
    diagnosis?: string | undefined;
    origin: Order['origin'];
    isUrgent: boolean;
    notes?: string | undefined;
    practiceIds: number[];
    createdBy?: string | undefined;
  },
): Promise<{ order: Order; lines: OrderPractice[] }> {
  const orderDate = new Date();

  const [ubInsurer, ubParticular] = await Promise.all([
    resolveUbValueByCode(db, params.insurerCode, orderDate),
    resolveUbValueByCode(db, 'PARTICULAR', orderDate),
  ]);
  if (!ubInsurer) throw new Error(`No UB value for insurer ${params.insurerCode}`);
  if (!ubParticular) throw new Error('No UB value for PARTICULAR');

  const catalog = params.practiceIds.length
    ? await db
        .select()
        .from(practice)
        .where(and(inArray(practice.id, params.practiceIds), eq(practice.active, true)))
    : [];

  const catalogById = new Map(catalog.map((p) => [p.id, p]));
  const priceablePractices: PriceablePractice[] = params.practiceIds
    .map((id) => catalogById.get(id))
    .filter((p): p is NonNullable<typeof p> => p != null)
    .map((p) => ({
      practiceId: p.id,
      nbuCode: p.nbuCode,
      name: p.name,
      units: p.units,
      isSpecialAct: p.isSpecialAct,
    }));

  const pricing = calculateOrderPricing({
    insurerCode: params.insurerCode,
    ubInsurer,
    ubParticular,
    isUrgent: params.isUrgent,
    practices: priceablePractices,
  });

  return db.transaction(async (tx) => {
    const [inserted] = await tx
      .insert(order)
      .values({
        patientId: params.patientId,
        insurerId: params.insurerId,
        insuranceAffiliateNumber: params.insuranceAffiliateNumber,
        referringDoctorId: params.referringDoctorId,
        referringDoctorName: params.referringDoctorName,
        referringDoctorMp: params.referringDoctorMp,
        diagnosis: params.diagnosis,
        origin: params.origin,
        isUrgent: params.isUrgent,
        notes: params.notes,
        totalParticular: pricing.totals.particular,
        totalInsurer: pricing.totals.insurer,
        totalPatientCopay: pricing.totals.patientCopay,
        ubValueUsed: pricing.ubValueUsed,
        createdBy: params.createdBy,
        orderDate,
      })
      .returning();
    if (!inserted) throw new Error('Insert order returned no row');

    const lines = await tx
      .insert(orderPractice)
      .values(
        pricing.lines.map((l, idx) => ({
          orderId: inserted.id,
          practiceId: l.practiceId ?? undefined,
          nbuCodeSnapshot: l.nbuCode,
          nameSnapshot: l.name,
          unitsSnapshot: l.units,
          ubValueSnapshot: l.ubValue,
          priceParticular: l.priceParticular,
          priceInsurer: l.priceInsurer,
          patientCopay: l.patientCopay,
          sortOrder: idx,
        })),
      )
      .returning();

    return { order: inserted, lines };
  });
}

export async function markOrderEmitted(
  db: Db,
  id: number,
  data: { pdfReportPath: string; pdfReportSignedBy: string },
): Promise<Order> {
  const [row] = await db
    .update(order)
    .set({
      status: 'emitida',
      pdfReportPath: data.pdfReportPath,
      pdfReportSignedBy: data.pdfReportSignedBy,
      pdfReportIssuedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(eq(order.id, id))
    .returning();
  if (!row) throw new Error('Order not found');
  return row;
}

/**
 * Update only the storage path for a re-rendered PDF. Used by the
 * self-healing `reports.signedUrl` flow when the original blob is gone
 * (order emitted before the bucket existed, manual deletion, etc).
 * Preserves `pdfReportIssuedAt` and `pdfReportSignedBy` — the audit trail
 * for the original emit must not move.
 */
export async function setOrderPdfPath(db: Db, id: number, path: string): Promise<void> {
  await db
    .update(order)
    .set({ pdfReportPath: path, updatedAt: new Date() })
    .where(eq(order.id, id));
}

/**
 * List the IDs of all orders whose PDF has been emitted. Used by the
 * "regenerate all reports" admin flow that runs after a lab-config change
 * propagates to past informes.
 */
export async function listEmittedOrderIds(db: Db): Promise<number[]> {
  const rows = await db
    .select({ id: order.id })
    .from(order)
    .where(eq(order.status, 'emitida'))
    .orderBy(desc(order.orderDate));
  return rows.map((r) => r.id);
}

export async function markOrderResultsLoaded(db: Db, id: number): Promise<Order> {
  const [row] = await db
    .update(order)
    .set({ status: 'resultados_cargados', updatedAt: new Date() })
    .where(eq(order.id, id))
    .returning();
  if (!row) throw new Error('Order not found');
  return row;
}
