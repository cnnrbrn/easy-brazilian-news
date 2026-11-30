import { z } from 'zod';

// The public feedback form. There's no login, so these limits are part of the spam defence.
export const sendFeedbackSchema = z
  .object({
    message: z.string().trim().min(1).max(2000),
    // Optional, for a reply. A form left empty sends "".
    email: z.string().trim().max(254).email().or(z.literal('')).optional(),
    // The page the visitor came from, so feedback about an episode says which one.
    page: z.string().max(500).optional(),
    // Honeypot: hidden from people, so only bots fill it in. The API drops those quietly.
    website: z.string().optional(),
  })
  .strict();

export type SendFeedbackInput = z.infer<typeof sendFeedbackSchema>;
