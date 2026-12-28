import { z } from 'zod';

// The API enforces these and the site's messages quote them.
export const EXPLANATIONS_PER_DAY_LOGGED_OUT = 3;
export const EXPLANATIONS_PER_DAY_LOGGED_IN = 30;

// Only the word's place in the transcript, never its text, as with translations.
export const explainWordSchema = z
  .object({
    transcriptPosition: z.number().int().min(0),
  })
  .strict();

export type ExplainWordInput = z.infer<typeof explainWordSchema>;

// Two paragraphs, separated by a blank line.
export type ExplainWordResponse = { explanation: string };
