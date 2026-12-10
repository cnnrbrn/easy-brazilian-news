import { z } from 'zod';

// The site's five cover colours, in the order they rotate. Colour is variety only, never a category.
// Starts with the colours the first three episodes got, so the rotation goes on from them.
export const coverColourSchema = z.enum(['coral', 'jade', 'blue', 'pink', 'sand']);

export type CoverColour = z.infer<typeof coverColourSchema>;

const DAY_IN_MS = 24 * 60 * 60 * 1000;

/**
 * From the date, so an episode is the same colour on the site and on YouTube, and never changes.
 * Each day moves one step along the rotation.
 */
export function coverColourFor(date: string): CoverColour {
  const rotation = coverColourSchema.options;
  // "2026-11-18" is read as midnight UTC, so the server's time zone can't shift the day.
  const daysSince1970 = Math.floor(Date.parse(date) / DAY_IN_MS);
  // The remainder is always a valid index; the fallback only satisfies the type checker.
  return rotation[daysSince1970 % rotation.length] ?? 'coral';
}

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
