import { and, eq, isNull } from 'drizzle-orm';

import type { Db } from '../client.js';
import { type Patient, patient } from '../schema/patient.js';

export async function findPatientByDni(db: Db, dni: string): Promise<Patient | undefined> {
  const rows = await db
    .select()
    .from(patient)
    .where(and(eq(patient.dni, dni), isNull(patient.deletedAt)))
    .limit(1);
  return rows[0];
}
