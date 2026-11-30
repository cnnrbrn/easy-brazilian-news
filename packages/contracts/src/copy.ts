import { z } from 'zod';

// The episode fields an LLM can write in the admin.
export const copyFieldSchema = z.enum(['summary', 'metaDescription']);

export type CopyField = z.infer<typeof copyFieldSchema>;

// The LLMs the admin can pick from. Only the ones with an API key set are offered.
export const copyProviderSchema = z.enum(['claude', 'openai', 'deepseek']);

export type CopyProvider = z.infer<typeof copyProviderSchema>;
