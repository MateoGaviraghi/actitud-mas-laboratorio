import { eq, sql } from 'drizzle-orm';

import type { Db } from '../client';
import { type OrderPractice, orderPractice } from '../schema/order-practice';
import { type Result, result, type resultFlagEnum } from '../schema/result';

export type ResultFlag = (typeof resultFlagEnum.enumValues)[number];

export type LineWithResult = {
  line: OrderPractice;
  result: Result | null;
};

export async function getResultsByOrder(db: Db, orderId: number): Promise<LineWithResult[]> {
  const rows = await db
    .select({ result, line: orderPractice })
    .from(orderPractice)
    .leftJoin(result, eq(result.orderPracticeId, orderPractice.id))
    .where(eq(orderPractice.orderId, orderId))
    .orderBy(orderPractice.sortOrder, orderPractice.id);
  return rows.map((r) => ({ line: r.line, result: r.result }));
}

export type UpsertResultInput = {
  orderPracticeId: number;
  valueNumeric?: string | undefined;
  valueText?: string | undefined;
  unit?: string | undefined;
  referenceRangeLow?: string | undefined;
  referenceRangeHigh?: string | undefined;
  flag?: ResultFlag | undefined;
  methodology?: string | undefined;
  notes?: string | undefined;
  enteredBy: string;
};

export async function upsertResult(db: Db, input: UpsertResultInput): Promise<Result> {
  const [row] = await db
    .insert(result)
    .values({
      orderPracticeId: input.orderPracticeId,
      valueNumeric: input.valueNumeric,
      valueText: input.valueText,
      unit: input.unit,
      referenceRangeLow: input.referenceRangeLow,
      referenceRangeHigh: input.referenceRangeHigh,
      flag: input.flag,
      methodology: input.methodology,
      notes: input.notes,
      enteredBy: input.enteredBy,
    })
    .onConflictDoUpdate({
      target: result.orderPracticeId,
      set: {
        valueNumeric: sql`excluded.value_numeric`,
        valueText: sql`excluded.value_text`,
        unit: sql`excluded.unit`,
        referenceRangeLow: sql`excluded.reference_range_low`,
        referenceRangeHigh: sql`excluded.reference_range_high`,
        flag: sql`excluded.flag`,
        methodology: sql`excluded.methodology`,
        notes: sql`excluded.notes`,
        enteredBy: sql`excluded.entered_by`,
        enteredAt: sql`now()`,
      },
    })
    .returning();
  if (!row) throw new Error('Upsert result returned no row');
  return row;
}
