import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  // No default: a wrong-but-present connection string is far harder to debug
  // than a missing one, and there is no sensible database to fall back to.
  DATABASE_URL: z
    .string()
    .url()
    .refine((value) => value.startsWith('postgresql://') || value.startsWith('postgres://'), {
      message: 'must be a postgresql:// connection string',
    }),
  ELEVENLABS_API_KEY: z.string().min(1),
  ELEVENLABS_VOICE_ID: z.string().min(1),
  ELEVENLABS_MODEL_ID: z.string().min(1).default('eleven_multilingual_v2'),
  // A short token is easy to guess, so refuse to start with one.
  RENDER_TOKEN: z.string().min(32),
});

export type Env = z.infer<typeof envSchema>;

/**
 * Parses process.env at boot. A missing or malformed variable must stop the
 * process here, not surface later as a 500 from whichever endpoint happened to
 * read it first.
 */
export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const parsed = envSchema.safeParse(source);

  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((issue) => `  ${issue.path.join('.')}: ${issue.message}`)
      .join('\n');

    throw new Error(`Invalid environment variables:\n${issues}`);
  }

  return parsed.data;
}
