import { z } from 'zod';

// The episode fields an LLM can write in the admin.
export const copyFieldSchema = z.enum(['summary', 'metaDescription']);

export type CopyField = z.infer<typeof copyFieldSchema>;
