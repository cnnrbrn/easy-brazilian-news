import { z } from 'zod';

// A bare domain, as web search takes it: no https:// and no path. Subdomains are searched too.
const DOMAIN = /^([a-z0-9-]+\.)+[a-z]{2,}$/;

// Empty prompts can be saved; writing a script refuses until there are some.
export const scriptPromptsSchema = z
  .object({
    writerPrompt: z.string().trim().max(50_000),
    checkerPrompt: z.string().trim().max(50_000),
    allowedSites: z
      .array(
        z
          .string()
          .trim()
          .toLowerCase()
          .regex(DOMAIN, {
            error: (issue) => `"${String(issue.input)}" isn't a domain like brasildefato.com.br`,
          }),
      )
      .max(100),
  })
  .strict();

export type ScriptPromptsInput = z.infer<typeof scriptPromptsSchema>;

// updatedAt is null until the first save.
export type ScriptPrompts = ScriptPromptsInput & { updatedAt: string | null };
