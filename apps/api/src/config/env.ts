import { z } from 'zod';

const commaSeparatedList = z
  .string()
  .default('')
  .transform((value) =>
    value
      .split(',')
      .map((item) => item.trim())
      .filter((item) => item.length > 0),
  );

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
  // Signs session cookies. Same rule as RENDER_TOKEN.
  BETTER_AUTH_SECRET: z.string().min(32),
  // Where the API is reached from the browser; auth links and cookies are built from it.
  BETTER_AUTH_URL: z.string().url(),
  // Comma-separated front ends allowed to call auth, e.g. the admin app.
  TRUSTED_ORIGINS: commaSeparatedList,
  // Comma-separated. Empty means nobody is admin, never everybody. See ADR 0004.
  ADMIN_EMAILS: commaSeparatedList.transform((emails) =>
    emails.map((email) => email.toLowerCase()),
  ),
  // Only needed in production; locally the codes are logged. See createEmailSender.
  RESEND_API_KEY: z.string().min(1).optional(),
  // e.g. "Easy Brazilian News <login@easybraziliannews.com>"
  EMAIL_FROM: z.string().min(1).optional(),
  // Optional: a provider without a key isn't offered in the admin.
  ANTHROPIC_API_KEY: z.string().min(1).optional(),
  OPENAI_API_KEY: z.string().min(1).optional(),
  DEEPSEEK_API_KEY: z.string().min(1).optional(),
  GLM_API_KEY: z.string().min(1).optional(),
  // Translates the word a reader clicks in a transcript. Optional: only translations need it.
  DEEPL_API_KEY: z.string().min(1).optional(),
  // Logged-out readers are counted by IP address, logged-in ones by account.
  TRANSLATIONS_PER_DAY_LOGGED_OUT: z.coerce.number().int().positive().default(10),
  TRANSLATIONS_PER_DAY_LOGGED_IN: z.coerce.number().int().positive().default(100),
  // "claude" tries Claude Sonnet as the script writer and checker.
  SCRIPT_MODELS: z.enum(['cheap', 'claude']).default('cheap'),
  // The Chromium that prints the transcript PDFs. See ADR 0013.
  BROWSER_URL: z.url({ protocol: /^wss?$/ }).default('ws://127.0.0.1:3002/'),
  // The web app as the browser reaches it, to open the print page.
  WEB_URL: z.url({ protocol: /^https?$/ }).default('http://localhost:3001'),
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
