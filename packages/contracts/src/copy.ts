import { z } from 'zod';

import { SLUG_PATTERN } from './slug.js';
import { youtubeTitlePrefixes } from './youtube.js';

// The episode fields an LLM can write in the admin.
export const copyFieldSchema = z.enum(['title', 'summary', 'metaDescription']);

export type CopyField = z.infer<typeof copyFieldSchema>;

// The LLMs the admin can pick from. Only the ones with an API key set are offered.
export const copyProviderSchema = z.enum(['claude', 'openai', 'deepseek']);

export type CopyProvider = z.infer<typeof copyProviderSchema>;

// The script as it is in the admin's Script field, saved or not.
export const writeCopySchema = z
  .object({
    field: copyFieldSchema,
    provider: copyProviderSchema,
    script: z.string().trim().min(1),
  })
  .strict();

export type WriteCopyInput = z.infer<typeof writeCopySchema>;

// Filled into the field in the admin; nothing is saved until the admin saves the episode.
export type WrittenCopy = { text: string };

export type CopyProviders = { providers: CopyProvider[] };

// The YouTube card's Generate: the LLM writes English story titles, and the API builds both fields.
// The slug and summary as they are in the admin's fields, saved or not.
export const writeYoutubeCopySchema = z
  .object({
    provider: copyProviderSchema,
    prefix: z.enum(youtubeTitlePrefixes),
    slug: z.string().trim().regex(SLUG_PATTERN, 'add a slug first'),
    summary: z.string(), // HTML, cleaned by the API, which rejects an empty one.
  })
  .strict();

export type WriteYoutubeCopyInput = z.infer<typeof writeYoutubeCopySchema>;

// Filled into the fields in the admin, like WrittenCopy.
export type WrittenYoutubeCopy = { youtubeTitle: string; youtubeDescription: string };
