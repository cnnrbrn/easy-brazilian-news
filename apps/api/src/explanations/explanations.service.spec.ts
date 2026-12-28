import { BadGatewayException } from '@nestjs/common';
import { afterAll, beforeEach, expect, it, vi } from 'vitest';

import { episodes } from '../db/schema';
import { createTestDb } from '../test/db';
import { ExplanationsService, type WordToExplain } from './explanations.service';

const { db, pool } = createTestDb();
const generate = vi.fn<() => Promise<string>>();
const explanations = new ExplanationsService(db, { deepseek: { generate } });

const script = 'Isso vai mudar. Mas isso é bom.';
let firstIsso: WordToExplain;
let secondIsso: WordToExplain;

beforeEach(async () => {
  generate.mockReset();
  await db.delete(episodes);
  const [episode] = await db
    .insert(episodes)
    .values({ date: '2026-09-01', title: 'Change', script, coverColour: 'coral' })
    .returning({ id: episodes.id });

  const episodeId = episode!.id;
  firstIsso = {
    episodeId,
    script,
    transcriptPosition: 0,
    wordInSentence: { word: 'Isso', sentence: 'Isso vai mudar.', wordPosition: 0 },
  };
  secondIsso = {
    episodeId,
    script,
    transcriptPosition: 4,
    wordInSentence: { word: 'isso', sentence: 'Mas isso é bom.', wordPosition: 1 },
  };
});

afterAll(async () => {
  await pool.end();
});

it('asks DeepSeek once for each place in the transcript', async () => {
  generate.mockResolvedValueOnce('The rule.').mockResolvedValueOnce('The change.');

  expect(await explanations.findOrExplain(firstIsso)).toBe('The rule.');
  expect(await explanations.findOrExplain(secondIsso)).toBe('The change.');
  expect(await explanations.findOrExplain(firstIsso)).toBe('The rule.');
  expect(generate).toHaveBeenCalledTimes(2);
});

it("doesn't save an empty answer", async () => {
  generate.mockResolvedValueOnce('').mockResolvedValueOnce('The rule.');

  await expect(explanations.findOrExplain(firstIsso)).rejects.toThrow(BadGatewayException);
  expect(await explanations.findOrExplain(firstIsso)).toBe('The rule.');
});
