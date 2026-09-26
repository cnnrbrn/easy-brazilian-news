import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { Client } from 'pg';

import { createTestDb, TEST_DATABASE_URL } from './db';

// Creates the test database if missing, then applies every migration to it.
export default async function setup(): Promise<void> {
  const url = new URL(TEST_DATABASE_URL);
  const name = url.pathname.slice(1);

  url.pathname = '/postgres';
  const admin = new Client({ connectionString: url.toString() });
  await admin.connect();

  const { rowCount } = await admin.query('select 1 from pg_database where datname = $1', [name]);
  if (!rowCount) await admin.query(`create database "${name}"`);
  await admin.end();

  const { db, pool } = createTestDb();
  await migrate(db, { migrationsFolder: 'drizzle' });
  await pool.end();
}
