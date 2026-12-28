import {
  EXPLANATIONS_PER_DAY_LOGGED_IN,
  EXPLANATIONS_PER_DAY_LOGGED_OUT,
  TRANSLATIONS_PER_DAY_LOGGED_IN,
  TRANSLATIONS_PER_DAY_LOGGED_OUT,
} from '@ebn/contracts';
import { Inject, Injectable } from '@nestjs/common';
import { lt, sql } from 'drizzle-orm';

import { DRIZZLE, type Database } from '../db/drizzle.module';
import { type DailyUsesTable, explanationUses, translationUses } from '../db/schema';

// Logged-out readers are counted by IP address, so people who share one share its limit.
export type Reader = { userId: string } | { ipAddress: string };

type DailyLimits = { loggedIn: number; loggedOut: number };

@Injectable()
export class DailyLimitService {
  constructor(@Inject(DRIZZLE) private readonly db: Database) {}

  /** Counts one translation for this reader. False if they have none left today. */
  countTranslation(reader: Reader): Promise<boolean> {
    return this.countUse(translationUses, reader, {
      loggedIn: TRANSLATIONS_PER_DAY_LOGGED_IN,
      loggedOut: TRANSLATIONS_PER_DAY_LOGGED_OUT,
    });
  }

  /** Counts one explanation for this reader. False if they have none left today. */
  countExplanation(reader: Reader): Promise<boolean> {
    return this.countUse(explanationUses, reader, {
      loggedIn: EXPLANATIONS_PER_DAY_LOGGED_IN,
      loggedOut: EXPLANATIONS_PER_DAY_LOGGED_OUT,
    });
  }

  private async countUse(
    usesTable: DailyUsesTable,
    reader: Reader,
    limits: DailyLimits,
  ): Promise<boolean> {
    const isLoggedIn = 'userId' in reader;
    const readerKey = isLoggedIn ? `user:${reader.userId}` : `ip:${reader.ipAddress}`;
    const limit = isLoggedIn ? limits.loggedIn : limits.loggedOut;

    // The day in UTC, such as "2026-12-27".
    const today = new Date().toISOString().slice(0, 10);
    await this.db.delete(usesTable).where(lt(usesTable.day, today));

    // One statement, so clicks at the same moment can't get past the limit. At the limit nothing is
    // updated, so no row comes back.
    const updatedRows = await this.db
      .insert(usesTable)
      .values({ reader: readerKey, day: today, uses: 1 })
      .onConflictDoUpdate({
        target: [usesTable.reader, usesTable.day],
        set: { uses: sql`${usesTable.uses} + 1` },
        setWhere: lt(usesTable.uses, limit),
      })
      .returning({ uses: usesTable.uses });

    return updatedRows.length > 0;
  }
}
