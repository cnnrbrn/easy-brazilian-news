import {
  BadGatewayException,
  BadRequestException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import type { CopyProvider, CopyProviders, WriteCopyInput, WrittenCopy } from '@ebn/contracts';
import { eq } from 'drizzle-orm';

import { DRIZZLE, type Database } from '../db/drizzle.module';
import { episodes } from '../db/schema';
import { copyPrompt } from './copy-prompt';
import type { TextGenerators } from './text-generators';

export const TEXT_GENERATORS = Symbol('TEXT_GENERATORS');

// The database column is varchar(160).
const META_DESCRIPTION_MAX = 160;

const PROVIDER_NAMES: Record<CopyProvider, string> = {
  claude: 'Claude',
  openai: 'OpenAI',
  deepseek: 'DeepSeek',
};

@Injectable()
export class CopyService {
  private readonly logger = new Logger('Copy');

  constructor(
    @Inject(DRIZZLE) private readonly db: Database,
    @Inject(TEXT_GENERATORS) private readonly generators: TextGenerators,
  ) {}

  providers(): CopyProviders {
    return { providers: Object.keys(this.generators) as CopyProvider[] };
  }

  // Writes from the saved script, and saves nothing.
  async write(episodeId: number, { field, provider }: WriteCopyInput): Promise<WrittenCopy> {
    const generator = this.generators[provider];
    const name = PROVIDER_NAMES[provider];

    if (!generator) throw new BadRequestException(`${name} has no API key set`);

    const [episode] = await this.db
      .select({ script: episodes.script })
      .from(episodes)
      .where(eq(episodes.id, episodeId));

    if (!episode) throw new NotFoundException(`Episode ${episodeId} not found`);

    let text: string;
    try {
      text = await generator.generate(copyPrompt(field, episode.script));
    } catch (error) {
      this.logger.error(`${name} failed to write the ${field}`, error);
      throw new BadGatewayException(`${name} couldn't write it. Try again, or pick another.`);
    }

    if (text === '') {
      throw new BadGatewayException(`${name} sent back nothing. Try again, or pick another.`);
    }

    // The model can ignore the limit in its instructions, and the column would reject it.
    if (field === 'metaDescription' && text.length > META_DESCRIPTION_MAX) {
      throw new BadGatewayException(
        `${name} wrote ${text.length} characters, over the ${META_DESCRIPTION_MAX} limit. Try again.`,
      );
    }

    return { text };
  }
}
