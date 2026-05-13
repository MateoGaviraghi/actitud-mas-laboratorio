import { eq } from 'drizzle-orm';

import type { Db } from '../client';
import { type LabConfig, labConfig } from '../schema/lab-config';

export async function getLabConfig(db: Db): Promise<LabConfig | undefined> {
  const rows = await db.select().from(labConfig).limit(1);
  return rows[0];
}

export async function getLabConfigById(db: Db, id: number): Promise<LabConfig | undefined> {
  const rows = await db.select().from(labConfig).where(eq(labConfig.id, id)).limit(1);
  return rows[0];
}
