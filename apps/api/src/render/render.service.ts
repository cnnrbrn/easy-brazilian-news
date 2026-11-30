import { ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { eq } from 'drizzle-orm';

import { DRIZZLE, type Database } from '../db/drizzle.module';
import { episodes } from '../db/schema';

@Injectable()
export class RenderService {
  constructor(@Inject(DRIZZLE) private readonly db: Database) {}

  async findEpisode(id: number) {
    const [row] = await this.db
      .select({
        words: episodes.words,
        audioData: episodes.audioData,
        thumbnailImage: episodes.thumbnailImage,
      })
      .from(episodes)
      .where(eq(episodes.id, id));

    if (!row) throw new NotFoundException(`Episode ${id} not found`);
    if (!row.words || !row.audioData) throw new ConflictException('Episode has no audio yet');

    // JSON can't hold raw bytes, so the audio and thumbnail travel as base64.
    // No thumbnail yet is not an error: the video can still be rendered.
    return {
      words: row.words,
      audioBase64: row.audioData.toString('base64'),
      thumbnailBase64: row.thumbnailImage?.toString('base64') ?? null,
    };
  }

  async markDone(id: number): Promise<void> {
    const now = new Date();
    const [row] = await this.db
      .update(episodes)
      .set({ renderStatus: 'done', renderedAt: now, updatedAt: now })
      .where(eq(episodes.id, id))
      .returning({ id: episodes.id });

    if (!row) throw new NotFoundException(`Episode ${id} not found`);
  }
}
