import {
  BadGatewayException,
  BadRequestException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import type { GeneratedThumbnails, GenerateThumbnailsInput } from '@ebn/contracts';
import { eq } from 'drizzle-orm';

import { DRIZZLE, type Database } from '../db/drizzle.module';
import { episodes } from '../db/schema';
import type { ImageGenerator } from './image-generator';
import { thumbnailPrompt } from './thumbnail-prompt';

// Null when OPENAI_API_KEY isn't set.
export const IMAGE_GENERATOR = Symbol('IMAGE_GENERATOR');

// Candidates per click: enough to pick from, and each one costs money.
const CANDIDATES = 3;

@Injectable()
export class ThumbnailsService {
  private readonly logger = new Logger('Thumbnails');

  constructor(
    @Inject(DRIZZLE) private readonly db: Database,
    @Inject(IMAGE_GENERATOR) private readonly generator: ImageGenerator | null,
  ) {}

  // Saves nothing: the admin picks one and sends it back to be saved.
  async generate(
    episodeId: number,
    { headline, colour }: GenerateThumbnailsInput,
  ): Promise<GeneratedThumbnails> {
    if (!this.generator) throw new BadRequestException('OpenAI has no API key set');

    const [episode] = await this.db
      .select({ date: episodes.date })
      .from(episodes)
      .where(eq(episodes.id, episodeId));

    if (!episode) throw new NotFoundException(`Episode ${episodeId} not found`);

    const prompt = thumbnailPrompt({ title: headline, date: episode.date, colour });

    let pngs: Buffer[];
    try {
      pngs = await this.generator.generate({ prompt, count: CANDIDATES });
    } catch (error) {
      this.logger.error('OpenAI failed to draw the thumbnails', error);
      throw new BadGatewayException("OpenAI couldn't draw them. Try again.");
    }

    return { thumbnails: pngs.map((png) => png.toString('base64')) };
  }
}
