import 'dotenv/config';

import { join } from 'node:path';

import { Logger } from '@nestjs/common';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { Pool } from 'pg';

import { loadEnv } from './config/env';

// Production runs this from the built image, where drizzle-kit (a dev package) isn't installed.
async function runMigrations(): Promise<void> {
  const logger = new Logger('Migrate');
  const env = loadEnv();
  const pool = new Pool({ connectionString: env.DATABASE_URL });

  try {
    // dist/migrate.js -> drizzle/, so it works whatever folder it's run from.
    await migrate(drizzle(pool), { migrationsFolder: join(__dirname, '..', 'drizzle') });
    logger.log('Migrations applied');
  } finally {
    await pool.end();
  }
}

runMigrations().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
