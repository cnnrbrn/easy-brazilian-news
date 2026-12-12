import { z } from 'zod';

// The site's five cover colours, in the order they rotate. Colour is variety only, never a category.
// Starts with the colours the first three episodes got, so the rotation goes on from them.
export const coverColours = ['coral', 'jade', 'blue', 'pink', 'sand'] as const;
export const coverColourSchema = z.enum(coverColours);

export type CoverColour = z.infer<typeof coverColourSchema>;

export const generateThumbnailsSchema = z
  .object({
    // The main story in English, typed in the admin. Longer headlines don't fit at thumbnail size.
    headline: z.string().trim().min(1).max(40),
    // Optional art direction typed in the admin, such as "a judge's gavel, no laptops".
    direction: z.string().trim().max(300).optional(),
  })
  .strict();

export type GenerateThumbnailsInput = z.infer<typeof generateThumbnailsSchema>;

// Base64 PNGs, shown in the admin to pick from. Nothing is saved until one is picked.
export type GeneratedThumbnails = { thumbnails: string[] };
