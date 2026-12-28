import {
  EXPLANATIONS_PER_DAY_LOGGED_OUT,
  TRANSLATIONS_PER_DAY_LOGGED_IN,
  TRANSLATIONS_PER_DAY_LOGGED_OUT,
} from '@ebn/contracts';
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { explanationUses, translationUses } from '../db/schema';
import { createTestDb } from '../test/db';
import { DailyLimitService, type Reader } from './daily-limit.service';

const { db, pool } = createTestDb();
const dailyLimit = new DailyLimitService(db);

async function useTranslations(reader: Reader, count: number) {
  for (let used = 0; used < count; used++) {
    expect(await dailyLimit.countTranslation(reader)).toBe(true);
  }
}

beforeEach(async () => {
  await db.delete(translationUses);
  await db.delete(explanationUses);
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

    await useTranslations(loggedOut, TRANSLATIONS_PER_DAY_LOGGED_OUT);
    expect(await dailyLimit.countTranslation(loggedOut)).toBe(false);

    await useTranslations(loggedIn, TRANSLATIONS_PER_DAY_LOGGED_IN);
    expect(await dailyLimit.countTranslation(loggedIn)).toBe(false);
  });

  it('counts explanations separately from translations', async () => {
    const reader = { ipAddress: '203.0.113.1' };

    for (let used = 0; used < EXPLANATIONS_PER_DAY_LOGGED_OUT; used++) {
      expect(await dailyLimit.countExplanation(reader)).toBe(true);
    }
    expect(await dailyLimit.countExplanation(reader)).toBe(false);
    expect(await dailyLimit.countTranslation(reader)).toBe(true);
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
