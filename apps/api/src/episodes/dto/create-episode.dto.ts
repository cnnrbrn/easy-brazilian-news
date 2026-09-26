import { z } from 'zod';

// Strict: reject pipeline-owned fields (slug, words, status) instead of ignoring them.
export const createEpisodeSchema = z
  .object({
    // Kept as a string so no timezone gets involved.
    date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'must be a YYYY-MM-DD date')
      .refine((value) => !Number.isNaN(Date.parse(value)), {
        message: 'must be a real calendar date',
      }),
    title: z.string().trim().min(1).max(200),
    script: z.string().trim().min(1),
    summary: z.string().trim().min(1).optional(),
    metaDescription: z.string().trim().max(160).optional(), // varchar(160)
  })
  .strict();

export type CreateEpisodeDto = z.infer<typeof createEpisodeSchema>;
