import {
  Global,
  Inject,
  Logger,
  Module,
  type OnApplicationShutdown,
} from '@nestjs/common';
import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';

import { ENV } from '../config/config.module';
import type { Env } from '../config/env';
import * as schema from './schema';

export const PG_POOL = Symbol('PG_POOL');
export const DRIZZLE = Symbol('DRIZZLE');

export type Database = NodePgDatabase<typeof schema>;

/**
 * The pool is built here and injected everywhere else. No service may call
 * `new Pool()` in its own constructor - that is the one thing this project
 * exists to avoid, because it makes the service impossible to test without
 * mocking the module.
 */
@Global()
@Module({
  providers: [
    {
      provide: PG_POOL,
      inject: [ENV],
      useFactory: (env: Env): Pool => {
        const pool = new Pool({ connectionString: env.DATABASE_URL });

        // An idle client losing its connection emits 'error' on the pool.
        // Unhandled, that is an uncaught exception and Node exits - so a
        // database restart would kill the process and take liveness with it.
        // Readiness is what should fail here, not the container.
        pool.on('error', (error) => {
          new Logger('PgPool').error(error.message);
        });

        return pool;
      },
    },
    {
      provide: DRIZZLE,
      inject: [PG_POOL],
      useFactory: (pool: Pool): Database => drizzle(pool, { schema }),
    },
  ],
  exports: [PG_POOL, DRIZZLE],
})
export class DrizzleModule implements OnApplicationShutdown {
  constructor(@Inject(PG_POOL) private readonly pool: Pool) {}

  // Without this, connections stay open and shutdown hangs.
  async onApplicationShutdown(): Promise<void> {
    await this.pool.end();
  }
}
