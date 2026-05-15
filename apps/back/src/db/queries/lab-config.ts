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

export type UpdateLabConfigInput = {
  legalName: string;
  cuit: string;
  streetAddress: string;
  city: string;
  province: string;
  phone?: string | undefined;
  email?: string | undefined;
  signingProfessionalName: string;
  signingProfessionalMp: string;
  logoUrl?: string | undefined;
  shortName?: string | undefined;
};

/**
 * Update the singleton lab_config row. Phase 1 assumes a single row exists
 * (seeded). If none exists we insert one — this keeps the admin form from
 * dead-ending if the seed never ran.
 */
export async function updateLabConfig(db: Db, input: UpdateLabConfigInput): Promise<LabConfig> {
  const current = await getLabConfig(db);
  const payload = {
    legalName: input.legalName,
    cuit: input.cuit,
    streetAddress: input.streetAddress,
    city: input.city,
    province: input.province,
    phone: input.phone ?? null,
    email: input.email ?? null,
    signingProfessionalName: input.signingProfessionalName,
    signingProfessionalMp: input.signingProfessionalMp,
    logoUrl: input.logoUrl ?? null,
    shortName: input.shortName ?? null,
    updatedAt: new Date(),
  };

  if (!current) {
    const [row] = await db.insert(labConfig).values(payload).returning();
    if (!row) throw new Error('Insert lab_config returned no row');
    return row;
  }

  const [row] = await db
    .update(labConfig)
    .set(payload)
    .where(eq(labConfig.id, current.id))
    .returning();
  if (!row) throw new Error('Update lab_config returned no row');
  return row;
}
