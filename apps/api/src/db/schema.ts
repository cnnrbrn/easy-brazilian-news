import type { CoverColour, Word } from '@ebn/contracts';
import { sql } from 'drizzle-orm';
import {
  check,
  customType,
  date,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  real,
  serial,
  text,
  timestamp,
  varchar,
} from 'drizzle-orm/pg-core';

/**
 * Drizzle has no built-in bytea column. Audio lives in Postgres rather than
 * object storage because an episode is ~5MB and there are a couple a week —
 * see the ADR on where that stops being true.
 */
const bytea = customType<{ data: Buffer; driverData: Buffer }>({
  dataType: () => 'bytea',
});

export const episodes = pgTable(
  'episodes',
  {
    id: serial('id').primaryKey(),

    // One episode per day. The unique constraint is the real guard against
    // double-creation; the admin UI only makes it harder to do by accident.
    date: date('date').notNull().unique(),
    title: text('title').notNull(),
    // Empty until the admin sets one. Publishing needs it.
    slug: text('slug').unique(),

    // Locked once audio_data is present: the timings below were produced from
    // this exact text, so editing it invalidates them with no visible error.
    script: text('script').notNull(),

    audioData: bytea('audio_data'),
    audioDurationSecs: real('audio_duration_secs'),
    words: jsonb('words').$type<Word[]>(),

    // Plain varchar, not a Postgres enum: adding a value to an enum needs its
    // own migration, and these will gain values.
    renderStatus: varchar('render_status', { length: 20 }).notNull().default('pending'),
    renderedAt: timestamp('rendered_at', { withTimezone: true }),

    youtubeUrl: varchar('youtube_url', { length: 255 }),
    // PNG, read only by the renderer. See ADR 0007.
    thumbnailImage: bytea('thumbnail_image'),
    // Saved, not worked out, so it never changes once the thumbnail is on YouTube.
    coverColour: varchar('cover_colour', { length: 10 }).$type<CoverColour>().notNull(),

    summary: text('summary'),
    metaDescription: varchar('meta_description', { length: 160 }),
    // YouTube's limits: 100 characters for a title, 5,000 for a description.
    youtubeTitle: varchar('youtube_title', { length: 100 }),
    youtubeDescription: varchar('youtube_description', { length: 5000 }),

    status: varchar('status', { length: 20 }).notNull().default('draft'),

    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    // Serves the public list: published episodes, newest first.
    index('episodes_status_date_idx').on(table.status, table.date.desc()),
  ],
);

export type EpisodeRow = typeof episodes.$inferSelect;
export type NewEpisodeRow = typeof episodes.$inferInsert;

// Each transcript PDF is made on its first download, then kept and reused.
export const episodePdfs = pgTable(
  'episode_pdfs',
  {
    episodeId: integer('episode_id')
      .notNull()
      .references(() => episodes.id, { onDelete: 'cascade' }),
    theme: varchar('theme', { length: 10 }).$type<'light' | 'dark'>().notNull(),
    // The episode's updated_at when the PDF was made. If they differ, the episode was edited
    // since, so the PDF is made again.
    builtFrom: timestamp('built_from', { withTimezone: true }).notNull(),
    pdf: bytea('pdf').notNull(),
  },
  (table) => [primaryKey({ columns: [table.episodeId, table.theme] })],
);

// The prompts for writing scripts. Kept in the database, not the repo, because the repo is public.
// One row: the check stops a second one, so there's never a question of which is current.
export const scriptPrompts = pgTable(
  'script_prompts',
  {
    id: integer('id').primaryKey().default(1),
    writerPrompt: text('writer_prompt').notNull().default(''),
    checkerPrompt: text('checker_prompt').notNull().default(''),
    // Web search only searches these.
    allowedSites: text('allowed_sites')
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [check('script_prompts_one_row', sql`${table.id} = 1`)],
);

// One row per sign-in code sent, to limit codes per email. Better Auth keeps only the latest code
// in `verifications`, so it can't be counted there. Rows older than an hour are deleted.
export const signInCodeSends = pgTable(
  'sign_in_code_sends',
  {
    id: serial('id').primaryKey(),
    email: text('email').notNull(),
    sentAt: timestamp('sent_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('sign_in_code_sends_email_sent_at_idx').on(table.email, table.sentAt)],
);

// DeepL's translations, saved so the same word is only paid for once. Keyed by the sentence, not the
// episode, so a sentence used in every episode, such as the opening, is shared.
export const wordTranslations = pgTable(
  'word_translations',
  {
    sentence: text('sentence').notNull(),
    // The word's place in the sentence, counted from 0.
    wordPosition: integer('word_position').notNull(),
    translation: text('translation').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.sentence, table.wordPosition] })],
);

// The model's explanations. Keyed by the episode, unlike the translations: "Isso vai mudar" can be
// about something else in the next one. See ADR 0016.
export const wordExplanations = pgTable(
  'word_explanations',
  {
    episodeId: integer('episode_id')
      .notNull()
      .references(() => episodes.id, { onDelete: 'cascade' }),
    // The word's place in the whole transcript, counted from 0.
    transcriptPosition: integer('transcript_position').notNull(),
    explanation: text('explanation').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.episodeId, table.transcriptPosition] })],
);

// How many times each reader has used something today, for its daily limit. Holds logged-out readers'
// IP addresses, so rows from earlier days are deleted.
function dailyUsesTable(name: string) {
  return pgTable(
    name,
    {
      // "user:" and the user's id, or "ip:" and the IP address.
      reader: text('reader').notNull(),
      day: date('day').notNull(),
      uses: integer('uses').notNull(),
    },
    (table) => [primaryKey({ columns: [table.reader, table.day] })],
  );
}

export type DailyUsesTable = ReturnType<typeof dailyUsesTable>;

export const translationUses = dailyUsesTable('translation_uses');
export const explanationUses = dailyUsesTable('explanation_uses');

export * from './auth-schema';
