import { and, asc, desc, eq, isNull, lte, or, sql } from 'drizzle-orm';

import type { Db } from '../client';
import { type Insurer, insurer } from '../schema/insurer';
import { type UbValue, ubValue } from '../schema/ub-value';

export async function listInsurers(db: Db, onlyActive = true): Promise<Insurer[]> {
  const where = onlyActive ? eq(insurer.active, true) : undefined;
  return db.select().from(insurer).where(where).orderBy(asc(insurer.name));
}

export type InsurerWithCurrentUb = {
  insurerId: number;
  insurerCode: string;
  insurerName: string;
  requiresAuthorization: boolean;
  currentValue: string | null;
  validFrom: string | null;
};

export async function listCurrentUbForAllInsurers(db: Db): Promise<InsurerWithCurrentUb[]> {
  const rows = await db
    .select({
      insurerId: insurer.id,
      insurerCode: insurer.code,
      insurerName: insurer.name,
      requiresAuthorization: insurer.requiresAuthorization,
      currentValue: ubValue.value,
      validFrom: ubValue.validFrom,
    })
    .from(insurer)
    .leftJoin(ubValue, and(eq(ubValue.insurerId, insurer.id), isNull(ubValue.validTo)))
    .where(eq(insurer.active, true))
    .orderBy(asc(insurer.name));

  return rows.map((r) => ({
    insurerId: r.insurerId,
    insurerCode: r.insurerCode,
    insurerName: r.insurerName,
    requiresAuthorization: r.requiresAuthorization,
    currentValue: r.currentValue ?? null,
    validFrom: r.validFrom ? r.validFrom.toISOString().slice(0, 10) : null,
  }));
}

/**
 * UB value resolution: insurer at order_date. Falls back to the current
 * open row if no time-ranged row matches.
 */
export async function resolveUbValueByCode(
  db: Db,
  code: string,
  atDate?: Date,
): Promise<string | null> {
  const target = atDate ?? new Date();
  const [row] = await db
    .select({ value: ubValue.value })
    .from(ubValue)
    .innerJoin(insurer, eq(insurer.id, ubValue.insurerId))
    .where(
      and(
        eq(insurer.code, code),
        lte(ubValue.validFrom, target),
        or(isNull(ubValue.validTo), sql`${ubValue.validTo} > ${target}`),
      ),
    )
    .orderBy(desc(ubValue.validFrom))
    .limit(1);
  return row?.value ?? null;
}

export async function getInsurerById(db: Db, id: number): Promise<Insurer | undefined> {
  const rows = await db.select().from(insurer).where(eq(insurer.id, id)).limit(1);
  return rows[0];
}

export async function getInsurerByCode(db: Db, code: string): Promise<Insurer | undefined> {
  const rows = await db.select().from(insurer).where(eq(insurer.code, code)).limit(1);
  return rows[0];
}

export type InsertInsurerInput = {
  code: string;
  name: string;
  requiresAuthorization: boolean;
};

export async function insertInsurer(db: Db, input: InsertInsurerInput): Promise<Insurer> {
  const [row] = await db
    .insert(insurer)
    .values({
      code: input.code,
      name: input.name,
      requiresAuthorization: input.requiresAuthorization,
    })
    .returning();
  if (!row) throw new Error('Insert insurer returned no row');
  return row;
}

export type UpdateInsurerInput = {
  name: string;
  requiresAuthorization: boolean;
};

export async function updateInsurerById(
  db: Db,
  id: number,
  input: UpdateInsurerInput,
): Promise<Insurer | undefined> {
  const [row] = await db
    .update(insurer)
    .set({
      name: input.name,
      requiresAuthorization: input.requiresAuthorization,
      updatedAt: new Date(),
    })
    .where(eq(insurer.id, id))
    .returning();
  return row;
}

export async function setInsurerActive(
  db: Db,
  id: number,
  active: boolean,
): Promise<Insurer | undefined> {
  const [row] = await db
    .update(insurer)
    .set({ active, updatedAt: new Date() })
    .where(eq(insurer.id, id))
    .returning();
  return row;
}

/**
 * History of UB values for one insurer, newest first. The current open row
 * has validTo === null.
 */
export async function listUbValuesByInsurer(db: Db, insurerId: number): Promise<UbValue[]> {
  return db
    .select()
    .from(ubValue)
    .where(eq(ubValue.insurerId, insurerId))
    .orderBy(desc(ubValue.validFrom));
}

export type SetUbValueInput = {
  insurerId: number;
  value: string;
  validFrom: Date;
  notes?: string | undefined;
  createdBy?: string | undefined;
};

/**
 * Open a new UB value period for one insurer. Closes the previous open row
 * (validTo = NULL) by setting validTo to the new validFrom date, then
 * inserts the new open row. Wrapped in a transaction to satisfy the partial
 * unique index "at most one open row per insurer".
 */
export async function setUbValue(db: Db, input: SetUbValueInput): Promise<UbValue> {
  return db.transaction(async (tx) => {
    // Close current open row, if any.
    await tx
      .update(ubValue)
      .set({ validTo: input.validFrom })
      .where(and(eq(ubValue.insurerId, input.insurerId), isNull(ubValue.validTo)));

    const [row] = await tx
      .insert(ubValue)
      .values({
        insurerId: input.insurerId,
        value: input.value,
        validFrom: input.validFrom,
        notes: input.notes,
        createdBy: input.createdBy,
      })
      .returning();
    if (!row) throw new Error('Insert ub_value returned no row');
    return row;
  });
}
