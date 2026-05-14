import { and, asc, eq, ilike, inArray, or } from 'drizzle-orm';

import type { Db } from '../client';
import { type Practice, practice } from '../schema/practice';

export async function searchPractices(
  db: Db,
  query: string,
  limit = 200,
  section?: string,
): Promise<Practice[]> {
  const filters = [eq(practice.active, true)];
  if (section) filters.push(eq(practice.section, section));
  if (query) {
    const like = `%${query}%`;
    const orExpr = or(ilike(practice.name, like), ilike(practice.nbuCode, like));
    if (orExpr) filters.push(orExpr);
  }
  return db
    .select()
    .from(practice)
    .where(and(...filters))
    .orderBy(asc(practice.section), asc(practice.name))
    .limit(limit);
}

export async function getPracticesByIds(db: Db, ids: number[]): Promise<Practice[]> {
  if (ids.length === 0) return [];
  return db.select().from(practice).where(inArray(practice.id, ids));
}

export async function getPracticeByNbuCode(db: Db, nbuCode: string): Promise<Practice | undefined> {
  const rows = await db.select().from(practice).where(eq(practice.nbuCode, nbuCode)).limit(1);
  return rows[0];
}
