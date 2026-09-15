import {
  customType,
  date,
  index,
  jsonb,
  pgTable,
  real,
  serial,
  text,
  timestamp,
  varchar,
} from 'drizzle-orm/pg-core';

/**
 * A single word of the transcript, with the timings that came back from
 * ElevenLabs. `lineBreak` marks where the rendered video splits one on-screen
 * text block from the next.
 */
export type Word = {
  text: string;
  start: number;
  end: number;
  lineBreak?: true;
};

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
    slug: text('slug').notNull().unique(),

    // Locked once audio_data is present: the timings below were produced from
    // this exact text, so editing it invalidates them with no visible error.
    script: text('script').notNull(),

    audioData: bytea('audio_data'),
    audioDurationSecs: real('audio_duration_secs'),
    words: jsonb('words').$type<Word[]>(),

    // Plain varchar, not a Postgres enum: adding a value to an enum needs its
    // own migration, and these will gain values.
    renderStatus: varchar('render_status', { length: 20 })
      .notNull()
      .default('pending'),
    renderedAt: timestamp('rendered_at', { withTimezone: true }),

    youtubeUrl: varchar('youtube_url', { length: 255 }),

    summary: text('summary'),
    metaDescription: varchar('meta_description', { length: 160 }),

    status: varchar('status', { length: 20 }).notNull().default('draft'),

    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    // Serves the public list: published episodes, newest first.
    index('episodes_status_date_idx').on(table.status, table.date.desc()),
  ],
);

export type EpisodeRow = typeof episodes.$inferSelect;
export type NewEpisodeRow = typeof episodes.$inferInsert;
