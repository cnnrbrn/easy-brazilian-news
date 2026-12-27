import { afterAll, expect, it, vi } from 'vitest';

import type { Env } from '../config/env';
import { createTestDb } from '../test/db';
import { DeepLClient } from './deepl.client';
import { TranslationsService } from './translations.service';

const { db, pool } = createTestDb();

afterAll(async () => {
  await pool.end();
});

it('asks DeepL once for each word in a sentence, without its punctuation', async () => {
  const deepl = new DeepLClient({} as Env);
  const translateWord = vi
    .spyOn(deepl, 'translateWord')
    .mockImplementation(async (word) => `${word} in English`);
  const translations = new TranslationsService(db, deepl);

  const sentence = 'Nas urnas, o povo decide.';
  const urnas = { word: 'urnas,', sentence, wordPosition: 1 };
  const povo = { word: 'povo', sentence, wordPosition: 3 };

  expect(await translations.findOrTranslate(urnas)).toBe('urnas in English');
  expect(await translations.findOrTranslate(povo)).toBe('povo in English');
  expect(await translations.findOrTranslate(urnas)).toBe('urnas in English');
  expect(translateWord).toHaveBeenCalledTimes(2);
});
