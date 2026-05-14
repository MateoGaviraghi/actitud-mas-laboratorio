import { and, desc, eq, ilike, isNull, or, sql } from 'drizzle-orm';

import type { Db } from '../client';
import { type Doctor, type NewDoctor, doctor } from '../schema/doctor';

export async function searchDoctors(db: Db, query: string, limit = 20): Promise<Doctor[]> {
  if (!query) {
    return db
      .select()
      .from(doctor)
      .where(isNull(doctor.deletedAt))
      .orderBy(desc(doctor.createdAt))
      .limit(limit);
  }
  const like = `%${query}%`;
  return db
    .select()
    .from(doctor)
    .where(
      and(
        isNull(doctor.deletedAt),
        or(
          ilike(doctor.lastName, like),
          ilike(doctor.firstName, like),
          ilike(doctor.matricula, like),
        ),
      ),
    )
    .orderBy(desc(doctor.createdAt))
    .limit(limit);
}

export async function getDoctorById(db: Db, id: number): Promise<Doctor | undefined> {
  const rows = await db
    .select()
    .from(doctor)
    .where(and(eq(doctor.id, id), isNull(doctor.deletedAt)))
    .limit(1);
  return rows[0];
}

export async function getDoctorByMatricula(db: Db, matricula: string): Promise<Doctor | undefined> {
  const rows = await db
    .select()
    .from(doctor)
    .where(and(eq(doctor.matricula, matricula), isNull(doctor.deletedAt)))
    .limit(1);
  return rows[0];
}

export async function insertDoctor(db: Db, data: NewDoctor): Promise<Doctor> {
  const [row] = await db.insert(doctor).values(data).returning();
  if (!row) throw new Error('Insert doctor returned no row');
  return row;
}

export async function updateDoctorById(
  db: Db,
  id: number,
  data: Partial<NewDoctor>,
): Promise<Doctor | undefined> {
  const [row] = await db
    .update(doctor)
    .set({ ...data, updatedAt: new Date() })
    .where(eq(doctor.id, id))
    .returning();
  return row;
}

export async function softDeleteDoctor(db: Db, id: number): Promise<void> {
  await db.update(doctor).set({ deletedAt: sql`now()` }).where(eq(doctor.id, id));
}
