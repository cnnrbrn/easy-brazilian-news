import { Inject, Injectable } from '@nestjs/common';
import { lt, sql } from 'drizzle-orm';

import { ENV } from '../config/config.module';
import type { Env } from '../config/env';
import { DRIZZLE, type Database } from '../db/drizzle.module';
import { translationUses } from '../db/schema';

// Logged-out readers are counted by IP address, so people who share one share its limit.
export type Reader = { userId: string } | { ipAddress: string };

@Injectable()
export class DailyLimitService {
  constructor(
    @Inject(DRIZZLE) private readonly db: Database,
    @Inject(ENV) private readonly env: Env,
  ) {}

  /** Counts one translation for this reader. False if they have none left today. */
  async countTranslation(reader: Reader): Promise<boolean> {
    const isLoggedIn = 'userId' in reader;
    const readerKey = isLoggedIn ? `user:${reader.userId}` : `ip:${reader.ipAddress}`;
    const limit = isLoggedIn
      ? this.env.TRANSLATIONS_PER_DAY_LOGGED_IN
      : this.env.TRANSLATIONS_PER_DAY_LOGGED_OUT;

    // The day in UTC, such as "2026-12-27".
    const today = new Date().toISOString().slice(0, 10);
    await this.db.delete(translationUses).where(lt(translationUses.day, today));

    // One statement, so clicks at the same moment can't get past the limit. At the limit nothing is
    // updated, so no row comes back.
    const updatedRows = await this.db
      .insert(translationUses)
      .values({ reader: readerKey, day: today, uses: 1 })
      .onConflictDoUpdate({
        target: [translationUses.reader, translationUses.day],
        set: { uses: sql`${translationUses.uses} + 1` },
        setWhere: lt(translationUses.uses, limit),
      })
      .returning({ uses: translationUses.uses });

    return updatedRows.length > 0;
  }
}
