import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { desc, eq, sql } from 'drizzle-orm';

import { slugify } from '../common/slug';
import { DRIZZLE, type Database } from '../db/drizzle.module';
import { episodes } from '../db/schema';
import type { CreateEpisodeDto } from './dto/create-episode.dto';
import type { UpdateEpisodeDto } from './dto/update-episode.dto';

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
  audioDurationSecs: episodes.audioDurationSecs,
  words: episodes.words,
  renderedAt: episodes.renderedAt,
};

@Injectable()
export class EpisodesService {
  constructor(@Inject(DRIZZLE) private readonly db: Database) {}

  async create(dto: CreateEpisodeDto) {
    const [row] = await this.withConflicts(() =>
      this.db
        .insert(episodes)
        .values({ ...dto, slug: slugify(dto.title) })
        .returning(detailColumns),
    );

    return row!; // An insert that didn't throw returned its row.
  }

  list() {
    return this.db.select(listColumns).from(episodes).orderBy(desc(episodes.date));
  }

  async findOne(id: number) {
    const [row] = await this.db
      .select(detailColumns)
      .from(episodes)
      .where(eq(episodes.id, id));

    if (!row) throw new NotFoundException(`Episode ${id} not found`);

    return row;
  }

  // The slug is set once on create; changing it would break published URLs.
  async update(id: number, dto: UpdateEpisodeDto) {
    if (dto.script !== undefined) {
      const current = await this.findOne(id);

      if (current.hasAudio && dto.script !== current.script) {
        throw new ConflictException('Script is locked once audio exists');
      }
    }

    const [row] = await this.withConflicts(() =>
      this.db
        .update(episodes)
        .set({ ...dto, updatedAt: new Date() })
        .where(eq(episodes.id, id))
        .returning(detailColumns),
    );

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

  // Unique date or slug: a 409, not a 500.
  private async withConflicts<T>(query: () => Promise<T>): Promise<T> {
    try {
      return await query();
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException('An episode with that date or title already exists');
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
