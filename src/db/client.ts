import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';

import { getEnv } from '@/config/env.js';

import * as schema from './schema/index.js';

let cachedDb: ReturnType<typeof drizzle<typeof schema>> | undefined;

export function getDb(): ReturnType<typeof drizzle<typeof schema>> {
  if (cachedDb) return cachedDb;
  const env = getEnv();
  if (!env.DATABASE_URL) {
    throw new Error('DATABASE_URL is not set. Refusing to construct a Drizzle client.');
  }
  const client = postgres(env.DATABASE_URL, { prepare: false });
  cachedDb = drizzle(client, { schema });
  return cachedDb;
}

export type Db = ReturnType<typeof getDb>;
