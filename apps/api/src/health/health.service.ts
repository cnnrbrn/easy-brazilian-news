import { Inject, Injectable } from '@nestjs/common';
import { sql } from 'drizzle-orm';

import { DRIZZLE, type Database } from '../db/drizzle.module';

@Injectable()
export class HealthService {
  constructor(@Inject(DRIZZLE) private readonly db: Database) {}

  /**
   * Cheapest query that proves a connection can be checked out of the pool and
   * round-tripped. A pool that is exhausted or pointed at a dead host fails
   * here.
   */
  async isDatabaseReachable(): Promise<boolean> {
    try {
      await this.db.execute(sql`select 1`);
      return true;
    } catch {
      return false;
    }
  }
}
