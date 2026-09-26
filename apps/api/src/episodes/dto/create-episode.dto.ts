import { z } from 'zod';

// Strict: reject pipeline-owned fields (slug, words, status) instead of ignoring them.
export const createEpisodeSchema = z
  .object({
    // Kept as a string so no timezone gets involved.
    date: z.string().date('must be a real YYYY-MM-DD date'),
    title: z.string().trim().min(1).max(200),
    script: z.string().trim().min(1),
    summary: z.string().trim().min(1).optional(),
    metaDescription: z.string().trim().max(160).optional(), // varchar(160)
  })
  .strict();

export type CreateEpisodeDto = z.infer<typeof createEpisodeSchema>;
