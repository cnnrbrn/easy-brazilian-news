import { z } from 'zod';

// Only the word's place in the transcript, never its text, so the site can't be used as a free
// translator for anything else.
export const translateWordSchema = z
  .object({
    transcriptPosition: z.number().int().min(0),
  })
  .strict();

export type TranslateWordInput = z.infer<typeof translateWordSchema>;

export type TranslateWordResponse = { translation: string };
