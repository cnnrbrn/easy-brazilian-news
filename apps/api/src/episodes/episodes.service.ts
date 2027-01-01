import {
  BadGatewayException,
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import type { CreateEpisodeInput, LineBreaksInput, UpdateEpisodeInput } from '@ebn/contracts';
import * as Sentry from '@sentry/nestjs';
import { and, desc, eq, isNull, sql } from 'drizzle-orm';

import { ElevenLabsClient } from '../audio/elevenlabs.client';
import { findLineBreaks } from '../audio/line-breaks';
import { prepareScript } from '../audio/prepare-script';
import { toWords } from '../audio/word-timings';
import { DRIZZLE, type Database } from '../db/drizzle.module';
import { episodes } from '../db/schema';
import { cleanSummary } from './clean-summary';
import { nextCoverColour } from './next-cover-colour';
import { storyTitles } from './story-titles';

// Never select the audio bytes; ~5MB per row.
const listColumns = {
  id: episodes.id,
  date: episodes.date,
  title: episodes.title,
  slug: episodes.slug,
  status: episodes.status,
  renderStatus: episodes.renderStatus,
  youtubeUrl: episodes.youtubeUrl,
  hasAudio: sql<boolean>`${episodes.audioData} is not null`,
  createdAt: episodes.createdAt,
  updatedAt: episodes.updatedAt,
};

const detailColumns = {
  ...listColumns,
  script: episodes.script,
  summary: episodes.summary,
  metaDescription: episodes.metaDescription,
  youtubeTitle: episodes.youtubeTitle,
  youtubeDescription: episodes.youtubeDescription,
  audioDurationSecs: episodes.audioDurationSecs,
  words: episodes.words,
  renderedAt: episodes.renderedAt,
  // A flag, not the image: the bytes only go to the renderer.
  hasThumbnail: sql<boolean>`${episodes.thumbnailImage} is not null`,
};

// About 10 weeks of episodes at two a week.
export const PUBLIC_PAGE_SIZE = 20;

const publicColumns = {
  date: episodes.date,
  title: episodes.title,
  // Never null here: these queries only read published episodes, and publishing needs a slug.
  slug: sql<string>`${episodes.slug}`,
  summary: episodes.summary,
  youtubeUrl: episodes.youtubeUrl,
  audioDurationSecs: episodes.audioDurationSecs,
  coverColour: episodes.coverColour,
};

// An unsent field stays undefined, which Drizzle skips.
function emptyToNull(value: string | undefined) {
  return value === '' ? null : value;
}

@Injectable()
export class EpisodesService {
  private readonly logger = new Logger('Episodes');

  constructor(
    @Inject(DRIZZLE) private readonly db: Database,
    private readonly elevenLabs: ElevenLabsClient,
  ) {}

  async create(dto: CreateEpisodeInput) {
    const latestColour = await this.latestCoverColour();

    const [row] = await this.withConflicts(() =>
      this.db
        .insert(episodes)
        .values({
          ...dto,
          summary: dto.summary === undefined ? undefined : cleanSummary(dto.summary),
          metaDescription: emptyToNull(dto.metaDescription),
          coverColour: nextCoverColour(latestColour),
        })
        .returning(detailColumns),
    );

    return row!; // An insert that didn't throw returned its row.
  }

  list() {
    return this.db.select(listColumns).from(episodes).orderBy(desc(episodes.date));
  }

  // Served by the episodes_status_date_idx index.
  async listPublished(page: number) {
    const isPublished = eq(episodes.status, 'published');

    const [rows, total] = await Promise.all([
      this.db
        .select({ ...publicColumns, words: episodes.words })
        .from(episodes)
        .where(isPublished)
        .orderBy(desc(episodes.date))
        .limit(PUBLIC_PAGE_SIZE)
        .offset((page - 1) * PUBLIC_PAGE_SIZE),
      this.db.$count(episodes, isPublished),
    ]);

    return {
      // Only the titles are sent: the words are the whole transcript.
      episodes: rows.map(({ words, ...episode }) => ({
        ...episode,
        storyTitles: storyTitles(words),
      })),
      page,
      // At least 1, so an empty site still has a first page.
      pageCount: Math.max(1, Math.ceil(total / PUBLIC_PAGE_SIZE)),
    };
  }

  // A draft 404s like a missing slug, so nobody can tell it exists.
  async findPublished(slug: string) {
    const [row] = await this.db
      .select({
        ...publicColumns,
        metaDescription: episodes.metaDescription,
        words: episodes.words,
      })
      .from(episodes)
      .where(and(eq(episodes.slug, slug), eq(episodes.status, 'published')));

    if (!row) throw new NotFoundException(`Episode ${slug} not found`);

    return { ...row, storyTitles: storyTitles(row.words) };
  }

  async findOne(id: number) {
    const [row] = await this.db.select(detailColumns).from(episodes).where(eq(episodes.id, id));

    if (!row) throw new NotFoundException(`Episode ${id} not found`);

    return row;
  }

  // The MP3 on its own, for the admin's player. Never part of the episode JSON.
  async findAudio(id: number): Promise<Buffer> {
    const [row] = await this.db
      .select({ audioData: episodes.audioData })
      .from(episodes)
      .where(eq(episodes.id, id));

    if (!row?.audioData) throw new NotFoundException(`Episode ${id} has no audio`);
    return row.audioData;
  }

  // The slug comes from the title on create. The admin can change it, which breaks old links once published.
  async update(id: number, dto: UpdateEpisodeInput) {
    if (dto.script !== undefined) {
      const current = await this.findOne(id);

      if (current.hasAudio && dto.script !== current.script) {
        throw new ConflictException('Script is locked once audio exists');
      }
    }

    if (dto.status === 'published') {
      const current = await this.findOne(id);

      if (!(dto.youtubeUrl ?? current.youtubeUrl)) {
        throw new BadRequestException('Add the YouTube URL before publishing');
      }
      // The slug is the episode's address on the site.
      if (!(dto.slug ?? current.slug)) {
        throw new BadRequestException('Add a slug before publishing');
      }
      if (!(dto.title ?? current.title)) {
        throw new BadRequestException('Add a title before publishing');
      }
    }

    const [row] = await this.withConflicts(() =>
      this.db
        .update(episodes)
        .set({
          ...dto,
          summary: dto.summary === undefined ? undefined : cleanSummary(dto.summary),
          metaDescription: emptyToNull(dto.metaDescription),
          slug: emptyToNull(dto.slug),
          youtubeTitle: emptyToNull(dto.youtubeTitle),
          youtubeDescription: emptyToNull(dto.youtubeDescription),
          updatedAt: new Date(),
        })
        .where(eq(episodes.id, id))
        .returning(detailColumns),
    );

    if (!row) throw new NotFoundException(`Episode ${id} not found`);

    return row;
  }

  // Saving audio is what locks the script (see update). replace reads the same script again,
  // for example after the voice settings change. The line breaks live on the words, so replacing
  // swaps any added by hand for new automatic ones.
  async generateAudio(id: number, replace = false) {
    const current = await this.findOne(id);

    if (current.script === '') throw new BadRequestException('Write the script first.');
    if (current.hasAudio && !replace) throw new ConflictException('Episode already has audio');
    // The video on YouTube would no longer match the transcript on the site.
    if (replace && current.status === 'published') {
      throw new ConflictException('Unpublish the episode before replacing its audio');
    }

    const { text, titles } = prepareScript(current.script);
    // Reported here: Nest doesn't log the 502 or its cause, and Sentry ignores it.
    const speech = await this.elevenLabs.textToSpeech(text).catch((error) => {
      this.logger.error(`ElevenLabs failed to make the audio for episode ${id}`, error);
      Sentry.captureException(error);
      throw new BadGatewayException('ElevenLabs request failed');
    });

    const words = toWords(speech.alignment, titles);
    const lineBreaks = new Set(findLineBreaks(words));
    const wordsWithBreaks = words.map((word, index) =>
      lineBreaks.has(index) ? { ...word, lineBreak: true as const } : word,
    );

    // A first generation only saves if the episode still has no audio. If another request saved
    // first, nothing updates and this 409s.
    const onlyIfNoAudio = and(eq(episodes.id, id), isNull(episodes.audioData));

    const [row] = await this.db
      .update(episodes)
      .set({
        audioData: speech.audio,
        audioDurationSecs: speech.alignment.character_end_times_seconds.at(-1) ?? 0,
        words: wordsWithBreaks,
        // Any video made so far was made from the old audio.
        renderStatus: 'pending',
        renderedAt: null,
        updatedAt: new Date(),
      })
      .where(replace ? eq(episodes.id, id) : onlyIfNoAudio)
      .returning(detailColumns);

    if (!row) throw new ConflictException('Episode already has audio');

    return row;
  }

  // Last write wins if two saves overlap; fine with one admin, and the timings can't change under it.
  async setLineBreaks(id: number, { lineBreaks }: LineBreaksInput) {
    const { words } = await this.findOne(id);

    if (!words) throw new ConflictException('Episode has no words until audio is generated');

    const outOfRange = lineBreaks.filter((index) => index >= words.length);
    if (outOfRange.length > 0) {
      throw new BadRequestException(`No word at index ${outOfRange.join(', ')}`);
    }

    const breaks = new Set(lineBreaks);
    // Rebuilt from scratch so old flags are cleared.
    const updated = words.map(({ text, start, end, title }, index) => ({
      text,
      start,
      end,
      ...(title && { title }),
      ...(breaks.has(index) && { lineBreak: true as const }),
    }));

    const [row] = await this.db
      .update(episodes)
      .set({ words: updated, updatedAt: new Date() })
      .where(eq(episodes.id, id))
      .returning(detailColumns);

    if (!row) throw new NotFoundException(`Episode ${id} not found`);

    return row;
  }

  async remove(id: number): Promise<void> {
    const [row] = await this.db
      .delete(episodes)
      .where(eq(episodes.id, id))
      .returning({ id: episodes.id });

    if (!row) throw new NotFoundException(`Episode ${id} not found`);
  }

  // From the newest date, since that's the episode next to the new one on the site.
  private async latestCoverColour() {
    const [latest] = await this.db
      .select({ coverColour: episodes.coverColour })
      .from(episodes)
      .orderBy(desc(episodes.date))
      .limit(1);

    return latest?.coverColour ?? null;
  }

  // Unique date or slug: a 409, not a 500.
  private async withConflicts<T>(query: () => Promise<T>): Promise<T> {
    try {
      return await query();
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException('An episode with that date or slug already exists');
      }
      throw error;
    }
  }
}

// Drizzle wraps driver errors, so the Postgres code may be on `cause`.
function isUniqueViolation(error: unknown): boolean {
  const code = (e: unknown) => (e as { code?: string } | null)?.code;

  return code(error) === '23505' || code((error as { cause?: unknown })?.cause) === '23505';
}
