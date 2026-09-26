import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { inject } from 'vitest';

import type { Database } from '../db/drizzle.module';
import * as schema from '../db/schema';

export function testDatabaseUrl(): string {
  return inject('databaseUrl');
}

export function createTestDb(): { db: Database; pool: Pool } {
  const pool = new Pool({ connectionString: testDatabaseUrl() });

  return { db: drizzle(pool, { schema }), pool };
}
