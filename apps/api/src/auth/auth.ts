import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';

import type { Env } from '../config/env';
import type { Database } from '../db/drizzle.module';
import * as schema from '../db/schema';

/** Built from injected config and database, like every other service, so tests can use their own. */
export function createAuth(db: Database, env: Env) {
  return betterAuth({
    database: drizzleAdapter(db, { provider: 'pg', usePlural: true, schema }),
    secret: env.BETTER_AUTH_SECRET,
    baseURL: env.BETTER_AUTH_URL,
    trustedOrigins: env.TRUSTED_ORIGINS,
    // Better Auth only enforces limits in production. In memory they would reset on every deploy.
    rateLimit: { storage: 'database' },
  });
}

export type Auth = ReturnType<typeof createAuth>;
