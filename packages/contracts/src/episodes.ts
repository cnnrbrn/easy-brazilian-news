import { z } from 'zod';

import { SLUG_PATTERN } from './slug.js';
import type { CoverColour } from './thumbnails.js';
import { youtubeId } from './youtube.js';

const NO_ANGLE_BRACKETS = /^[^<>]*$/;
const NO_ANGLE_BRACKETS_MESSAGE = 'YouTube does not allow < or >';

/**
 * A single word of the transcript, with the timings that came back from
 * ElevenLabs. `lineBreak` marks where the rendered video splits one on-screen
 * text block from the next. `title` marks the words of a story title, written
 * as a "# " line in the script.
 */
export type Word = {
  text: string;
  start: number;
  end: number;
  lineBreak?: true;
  title?: true;
};

// An estimate: the real wrapping happens in the Python renderer, where about 7 lines fit.
export const MAX_BLOCK_CHARACTERS = 200;

// Strict: reject pipeline-owned fields (slug, words, status) instead of ignoring them.
export const createEpisodeSchema = z
  .object({
    // Kept as a string so no timezone gets involved.
    date: z.iso.date('must be a real YYYY-MM-DD date'),
    title: z.string().trim().max(200), // Can be empty until publishing.
    script: z.string().trim(), // Can be empty until audio is generated.
    summary: z.string().trim().optional(), // HTML, cleaned by the API. Empty clears it.
    metaDescription: z.string().trim().max(160).optional(), // varchar(160)
  })
  .strict();

export type CreateEpisodeInput = z.infer<typeof createEpisodeSchema>;

// The script lock depends on row state, so the API's service enforces it.
export const updateEpisodeSchema = createEpisodeSchema
  .partial()
  .extend({
    status: z.enum(['draft', 'published']).optional(),
    // The episode's URL on the site. Changing it after publishing breaks links to the old one.
    // Empty clears it.
    slug: z
      .string()
      .trim()
      .max(200)
      .regex(SLUG_PATTERN, 'use lowercase letters, numbers and single hyphens')
      .or(z.literal(''))
      .optional(),
    // Any URL isn't enough: the site needs a video ID from it to play the episode.
    youtubeUrl: z
      .string()
      .max(255)
      .refine((url) => youtubeId(url) !== null, 'must be a link to a YouTube video')
      .optional(),
    // Empty clears them. YouTube refuses < and > in both.
    youtubeTitle: z
      .string()
      .trim()
      .max(100)
      .regex(NO_ANGLE_BRACKETS, NO_ANGLE_BRACKETS_MESSAGE)
      .optional(),
    youtubeDescription: z
      .string()
      .trim()
      .max(5000)
      .regex(NO_ANGLE_BRACKETS, NO_ANGLE_BRACKETS_MESSAGE)
      .optional(),
  })
  // An empty body would build an UPDATE with nothing to set.
  .refine((value) => Object.keys(value).length > 0, {
    message: 'must contain at least one field to update',
  });

export type UpdateEpisodeInput = z.infer<typeof updateEpisodeSchema>;

// Indexes only, so the client can never change the timings. The upper bound depends on the episode, so the service checks it.
export const lineBreaksSchema = z
  .object({
    lineBreaks: z.array(z.number().int().nonnegative()),
  })
  .strict();

export type LineBreaksInput = z.infer<typeof lineBreaksSchema>;

// Responses as JSON: timestamps arrive as ISO strings.
export type EpisodeListItem = {
  id: number;
  date: string;
  title: string;
  slug: string | null;
  status: string;
  renderStatus: string;
  youtubeUrl: string | null;
  hasAudio: boolean;
  createdAt: string;
  updatedAt: string;
};

export type EpisodeDetail = EpisodeListItem & {
  script: string;
  summary: string | null;
  metaDescription: string | null;
  youtubeTitle: string | null;
  youtubeDescription: string | null;
  audioDurationSecs: number | null;
  words: Word[] | null;
  renderedAt: string | null;
  // Whether a YouTube thumbnail has been picked. The image itself only goes to the renderer.
  hasThumbnail: boolean;
};

// What the public site gets: published episodes only, without the script, words or audio.
export type PublicEpisode = {
  date: string;
  title: string;
  slug: string;
  summary: string | null;
  youtubeUrl: string | null;
  audioDurationSecs: number | null;
  // Saved on the episode, so the site's cover matches the YouTube thumbnail.
  coverColour: CoverColour;
  // Each story's title, in order. The first one goes on the cover.
  storyTitles: string[];
};

// One page of the public list, newest first.
export type PublicEpisodePage = {
  episodes: PublicEpisode[];
  page: number;
  pageCount: number;
};

// `?page=2` on the public list. Shared, so the site validates its URL the same way.
export const publicEpisodesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
});

export type PublicEpisodesQuery = z.infer<typeof publicEpisodesQuerySchema>;

// One published episode, with the words that make up its transcript.
export type PublicEpisodeDetail = PublicEpisode & {
  // For the page's meta description; the list doesn't need it.
  metaDescription: string | null;
  words: Word[] | null;
};
