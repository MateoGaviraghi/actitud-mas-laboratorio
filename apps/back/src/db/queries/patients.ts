import { and, desc, eq, ilike, isNull, or } from 'drizzle-orm';

import type { Db } from '../client';
import { type NewPatient, type Patient, patient } from '../schema/patient';

export async function searchPatients(db: Db, query: string, limit = 20): Promise<Patient[]> {
  if (!query) {
    return db
      .select()
      .from(patient)
      .where(isNull(patient.deletedAt))
      .orderBy(desc(patient.createdAt))
      .limit(limit);
  }
  const like = `%${query}%`;
  return db
    .select()
    .from(patient)
    .where(
      and(
        isNull(patient.deletedAt),
        or(ilike(patient.lastName, like), ilike(patient.firstName, like), ilike(patient.dni, like)),
      ),
    )
    .orderBy(desc(patient.createdAt))
    .limit(limit);
}

export async function getPatientById(db: Db, id: number): Promise<Patient | undefined> {
  const rows = await db
    .select()
    .from(patient)
    .where(and(eq(patient.id, id), isNull(patient.deletedAt)))
    .limit(1);
  return rows[0];
}

export async function getPatientByDni(db: Db, dni: string): Promise<Patient | undefined> {
  const rows = await db
    .select()
    .from(patient)
    .where(and(eq(patient.dni, dni), isNull(patient.deletedAt)))
    .limit(1);
  return rows[0];
}

export async function insertPatient(db: Db, data: NewPatient): Promise<Patient> {
  const [row] = await db.insert(patient).values(data).returning();
  if (!row) throw new Error('Insert patient returned no row');
  return row;
}

export async function updatePatientById(
  db: Db,
  id: number,
  data: Partial<NewPatient>,
): Promise<Patient | undefined> {
  const [row] = await db
    .update(patient)
    .set({ ...data, updatedAt: new Date() })
    .where(eq(patient.id, id))
    .returning();
  return row;
}

// Keep the original simple helper exported for compatibility.
export async function findPatientByDni(db: Db, dni: string): Promise<Patient | undefined> {
  return getPatientByDni(db, dni);
}
