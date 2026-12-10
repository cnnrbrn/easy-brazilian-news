import {
  BadGatewayException,
  BadRequestException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import {
  coverColourFor,
  type GeneratedThumbnails,
  type GenerateThumbnailsInput,
} from '@ebn/contracts';
import { eq } from 'drizzle-orm';

import { DRIZZLE, type Database } from '../db/drizzle.module';
import { episodes } from '../db/schema';
import type { ImageGenerator } from './image-generator';
import { mainStory, thumbnailPrompt, thumbnailSubjects } from './thumbnail-prompt';

// Null when OPENAI_API_KEY isn't set.
export const IMAGE_GENERATOR = Symbol('IMAGE_GENERATOR');

// The first 8 bytes of every PNG file.
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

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
    { headline, direction }: GenerateThumbnailsInput,
  ): Promise<GeneratedThumbnails> {
    // A local copy: TypeScript forgets the null check inside the callbacks below.
    const generator = this.generator;
    if (!generator) throw new BadRequestException('OpenAI has no API key set');

    const [episode] = await this.db
      .select({ date: episodes.date, script: episodes.script, coverColour: episodes.coverColour })
      .from(episodes)
      .where(eq(episodes.id, episodeId));

    if (!episode) throw new NotFoundException(`Episode ${episodeId} not found`);

    // The saved colour, so the thumbnail matches the episode's cover on the site.
    // Every row has one since migration 0003; the fallback goes when the column becomes NOT NULL.
    const colour = episode.coverColour ?? coverColourFor(episode.date);
    const story = mainStory(episode.script);
    // One call per subject, side by side, so it takes no longer than one call.
    const requests = thumbnailSubjects(direction).map((subject) => {
      const prompt = thumbnailPrompt({
        title: headline,
        date: episode.date,
        colour,
        subject,
        story,
        direction,
      });
      return generator.generate({ prompt, count: 1 });
    });

    let pngs: Buffer[];
    try {
      const results = await Promise.all(requests);
      pngs = results.flat();
    } catch (error) {
      this.logger.error('OpenAI failed to draw the thumbnails', error);
      throw new BadGatewayException("OpenAI couldn't draw them. Try again.");
    }

    return { thumbnails: pngs.map((png) => png.toString('base64')) };
  }

  async findImage(episodeId: number): Promise<Buffer> {
    const [row] = await this.db
      .select({ thumbnailImage: episodes.thumbnailImage })
      .from(episodes)
      .where(eq(episodes.id, episodeId));

    if (!row?.thumbnailImage) throw new NotFoundException(`Episode ${episodeId} has no thumbnail`);
    return row.thumbnailImage;
  }

  // The candidate the admin picked, sent back as raw PNG bytes.
  async save(episodeId: number, png: unknown): Promise<void> {
    // Without the image/png header the body parser leaves the body as an empty object.
    if (!Buffer.isBuffer(png) || !png.subarray(0, 8).equals(PNG_SIGNATURE)) {
      throw new BadRequestException('Send the thumbnail as a PNG, with Content-Type: image/png');
    }

    const [row] = await this.db
      .update(episodes)
      .set({ thumbnailImage: png, updatedAt: new Date() })
      .where(eq(episodes.id, episodeId))
      .returning({ id: episodes.id });

    if (!row) throw new NotFoundException(`Episode ${episodeId} not found`);
  }
}
