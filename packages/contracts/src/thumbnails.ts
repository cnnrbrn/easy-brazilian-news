import { z } from 'zod';

// The site's five cover colours. Colour is variety only, never a category.
export const coverColourSchema = z.enum(['coral', 'blue', 'pink', 'jade', 'sand']);

export type CoverColour = z.infer<typeof coverColourSchema>;

export const generateThumbnailsSchema = z
  .object({
    // The main story in English, typed in the admin. Longer headlines don't fit at thumbnail size.
    headline: z.string().trim().min(1).max(40),
    colour: coverColourSchema,
  })
  .strict();

export type GenerateThumbnailsInput = z.infer<typeof generateThumbnailsSchema>;

// Base64 PNGs, shown in the admin to pick from. Nothing is saved until one is picked.
export type GeneratedThumbnails = { thumbnails: string[] };
