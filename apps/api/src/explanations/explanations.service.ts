import { BadGatewayException, Inject, Injectable, Logger } from '@nestjs/common';
import { and, eq } from 'drizzle-orm';

import { TEXT_GENERATORS } from '../copy/copy.service';
import type { TextGenerators } from '../copy/text-generators';
import { DRIZZLE, type Database } from '../db/drizzle.module';
import { wordExplanations } from '../db/schema';
import type { WordInSentence } from '../translations/word-in-sentence';
import { explanationPrompt } from './explanation-prompt';

export type WordToExplain = {
  episodeId: number;
  script: string;
  transcriptPosition: number;
  wordInSentence: WordInSentence;
};

@Injectable()
export class ExplanationsService {
  private readonly logger = new Logger('Explanations');

  constructor(
    @Inject(DRIZZLE) private readonly db: Database,
    @Inject(TEXT_GENERATORS) private readonly generators: TextGenerators,
  ) {}

  /** The saved explanation, or a new one from DeepSeek, saved for next time. */
  async findOrExplain(wordToExplain: WordToExplain): Promise<string> {
    const { episodeId, transcriptPosition } = wordToExplain;

    const [saved] = await this.db
      .select({ explanation: wordExplanations.explanation })
      .from(wordExplanations)
      .where(
        and(
          eq(wordExplanations.episodeId, episodeId),
          eq(wordExplanations.transcriptPosition, transcriptPosition),
        ),
      );
    if (saved) return saved.explanation;

    // Logged here: Nest doesn't log the 502 or its cause.
    const explanation = await this.askDeepSeek(wordToExplain).catch((error) => {
      this.logger.error('DeepSeek failed to explain a word', error);
      throw new BadGatewayException('DeepSeek failed to explain the word');
    });

    // Two readers can click the same new word at once. The first one saved is kept.
    await this.db
      .insert(wordExplanations)
      .values({ episodeId, transcriptPosition, explanation })
      .onConflictDoNothing();

    return explanation;
  }

  private async askDeepSeek({ script, wordInSentence }: WordToExplain): Promise<string> {
    const { deepseek } = this.generators;
    if (!deepseek) throw new Error('DEEPSEEK_API_KEY is not set');

    const explanation = await deepseek.generate(explanationPrompt(script, wordInSentence));
    // Saved, an empty answer would stay empty for every reader.
    if (explanation === '') throw new Error('DeepSeek sent back nothing');

    return explanation;
  }
}
