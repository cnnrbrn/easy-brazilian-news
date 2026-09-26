import { z } from 'zod';

import { createEpisodeSchema } from './create-episode.dto';

// The script lock depends on row state, so the service enforces it.
export const updateEpisodeSchema = createEpisodeSchema
  .partial()
  .extend({
    status: z.enum(['draft', 'published']).optional(),
    youtubeUrl: z.string().url().max(255).optional(),
  })
  // An empty body would build an UPDATE with nothing to set.
  .refine((value) => Object.keys(value).length > 0, {
    message: 'must contain at least one field to update',
  });

export type UpdateEpisodeDto = z.infer<typeof updateEpisodeSchema>;
