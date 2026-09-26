import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';

import type { Database } from '../db/drizzle.module';
import * as schema from '../db/schema';

export const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? 'postgresql://ebn:ebn@localhost:5433/ebn_test';

export function createTestDb(): { db: Database; pool: Pool } {
  const pool = new Pool({ connectionString: TEST_DATABASE_URL });

  return { db: drizzle(pool, { schema }), pool };
}
