import { z } from 'zod';

// The API enforces these and the site's messages quote them.
export const TRANSLATIONS_PER_DAY_LOGGED_OUT = 10;
export const TRANSLATIONS_PER_DAY_LOGGED_IN = 100;

// Only the word's place in the transcript, never its text, so the site can't be used as a free
// translator for anything else.
export const translateWordSchema = z
  .object({
    transcriptPosition: z.number().int().min(0),
  })
  .strict();

export type TranslateWordInput = z.infer<typeof translateWordSchema>;

export type TranslateWordResponse = { translation: string };
