import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { Env } from '../config/env';
import { translationUses } from '../db/schema';
import { createTestDb } from '../test/db';
import { DailyLimitService } from './daily-limit.service';

const { db, pool } = createTestDb();
const dailyLimit = new DailyLimitService(db, {
  TRANSLATIONS_PER_DAY_LOGGED_OUT: 1,
  TRANSLATIONS_PER_DAY_LOGGED_IN: 2,
} as Env);

beforeEach(async () => {
  await db.delete(translationUses);
});

afterEach(() => {
  vi.useRealTimers();
});

afterAll(async () => {
  await pool.end();
});

describe('DailyLimitService', () => {
  it('refuses each reader once they reach their own limit', async () => {
    const loggedOut = { ipAddress: '203.0.113.1' };
    const loggedIn = { userId: 'ana' };

    expect(await dailyLimit.countTranslation(loggedOut)).toBe(true);
    expect(await dailyLimit.countTranslation(loggedOut)).toBe(false);

    expect(await dailyLimit.countTranslation(loggedIn)).toBe(true);
    expect(await dailyLimit.countTranslation(loggedIn)).toBe(true);
    expect(await dailyLimit.countTranslation(loggedIn)).toBe(false);
  });

  it("starts again the next day and deletes the day before's rows", async () => {
    // Only the date is faked: the database driver needs real timers.
    vi.useFakeTimers({ toFake: ['Date'] });

    vi.setSystemTime('2026-12-27T23:59:00Z');
    await dailyLimit.countTranslation({ ipAddress: '203.0.113.1' });
    await dailyLimit.countTranslation({ ipAddress: '203.0.113.2' });

    vi.setSystemTime('2026-12-28T00:01:00Z');
    expect(await dailyLimit.countTranslation({ ipAddress: '203.0.113.1' })).toBe(true);
    expect(await db.select().from(translationUses)).toEqual([
      { reader: 'ip:203.0.113.1', day: '2026-12-28', uses: 1 },
    ]);
  });
});
