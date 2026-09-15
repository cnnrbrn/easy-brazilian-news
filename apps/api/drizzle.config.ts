import 'dotenv/config';

import { defineConfig } from 'drizzle-kit';

import { loadEnv } from './src/config/env';

// drizzle-kit is a separate process from the app, so it validates the
// environment itself rather than inheriting anything from main.ts.
const env = loadEnv();

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/db/schema.ts',
  out: './drizzle',
  dbCredentials: {
    url: env.DATABASE_URL,
  },
  // Fails the command rather than silently discarding rows.
  strict: true,
  verbose: true,
});
