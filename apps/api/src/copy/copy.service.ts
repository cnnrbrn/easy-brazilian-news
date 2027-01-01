import {
  BadGatewayException,
  BadRequestException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import type {
  CopyProvider,
  CopyProviders,
  WriteCopyInput,
  WriteYoutubeCopyInput,
  WrittenCopy,
  WrittenYoutubeCopy,
} from '@ebn/contracts';
import * as Sentry from '@sentry/nestjs';
import { eq } from 'drizzle-orm';

import { DRIZZLE, type Database } from '../db/drizzle.module';
import { episodes } from '../db/schema';
import { cleanSummary } from '../episodes/clean-summary';
import { storyTitles } from '../episodes/story-titles';
import { copyPrompt, englishTitlesPrompt } from './copy-prompt';
import type { Prompt, TextGenerator } from './text-generator';
import type { TextGenerators } from './text-generators';
import { buildYoutubeCopy } from './youtube-copy';

export const TEXT_GENERATORS = Symbol('TEXT_GENERATORS');

// The database column is varchar(160).
const META_DESCRIPTION_MAX = 160;
// YouTube's limit, and the column's.
const YOUTUBE_TITLE_MAX = 100;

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

  // Writes from the script it's sent, and saves nothing.
  async write({ field, provider, script }: WriteCopyInput): Promise<WrittenCopy> {
    const generator = this.generatorFor(provider);
    const name = PROVIDER_NAMES[provider];

    const text = await this.generate(generator, name, copyPrompt(field, script), field);

    // The model can ignore the limit in its instructions, and the column would reject it.
    if (field === 'metaDescription' && text.length > META_DESCRIPTION_MAX) {
      throw new BadGatewayException(
        `${name} wrote ${text.length} characters, over the ${META_DESCRIPTION_MAX} limit. Try again.`,
      );
    }

    return { text };
  }

  // Writes from the slug and summary it's sent and the saved script and audio, and saves nothing.
  // The chapters need the audio's word timings.
  async writeYoutube(
    episodeId: number,
    { provider, prefix, slug, summary }: WriteYoutubeCopyInput,
  ): Promise<WrittenYoutubeCopy> {
    const generator = this.generatorFor(provider);
    const name = PROVIDER_NAMES[provider];

    const [episode] = await this.db
      .select({
        script: episodes.script,
        words: episodes.words,
      })
      .from(episodes)
      .where(eq(episodes.id, episodeId));

    if (!episode) throw new NotFoundException(`Episode ${episodeId} not found`);
    if (!episode.words) throw new BadRequestException('Generate the audio first.');

    const cleanedSummary = cleanSummary(summary);
    if (!cleanedSummary) throw new BadRequestException('Write the summary first.');

    const storyCount = storyTitles(episode.words).length;
    if (storyCount === 0) throw new BadRequestException('The script has no "# " story titles.');

    const text = await this.generate(
      generator,
      name,
      englishTitlesPrompt(episode.script),
      'YouTube titles',
    );
    const englishTitles = text
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line !== '');

    // Each title becomes a chapter, so one missing would put the rest at the wrong times.
    if (englishTitles.length !== storyCount) {
      throw new BadGatewayException(`${name} didn't write one title per story. Try again.`);
    }

    const copy = buildYoutubeCopy({
      prefix,
      englishTitles,
      summary: cleanedSummary,
      slug,
      script: episode.script,
      words: episode.words,
    });

    if (copy.youtubeTitle.length > YOUTUBE_TITLE_MAX) {
      throw new BadGatewayException(
        `The title came to ${copy.youtubeTitle.length} characters, over YouTube's ${YOUTUBE_TITLE_MAX}. Try again, or pick a shorter start.`,
      );
    }

    return copy;
  }

  private generatorFor(provider: CopyProvider): TextGenerator {
    const generator = this.generators[provider];
    if (!generator) throw new BadRequestException(`${PROVIDER_NAMES[provider]} has no API key set`);

    return generator;
  }

  private async generate(
    generator: TextGenerator,
    name: string,
    prompt: Prompt,
    what: string,
  ): Promise<string> {
    let text: string;
    try {
      text = await generator.generate(prompt);
    } catch (error) {
      this.logger.error(`${name} failed to write the ${what}`, error);
      Sentry.captureException(error);
      throw new BadGatewayException(`${name} couldn't write it. Try again, or pick another.`);
    }

    if (text === '') {
      throw new BadGatewayException(`${name} sent back nothing. Try again, or pick another.`);
    }

    return text;
  }
}
