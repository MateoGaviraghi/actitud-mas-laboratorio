import { and, asc, desc, eq, isNull, lte, or, sql } from 'drizzle-orm';

import type { Db } from '../client';
import { type Insurer, insurer } from '../schema/insurer';
import { ubValue } from '../schema/ub-value';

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
