import { BadGatewayException, Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';
import * as Sentry from '@sentry/nestjs';
import { and, eq } from 'drizzle-orm';

import type { TextGenerator } from '../copy/text-generator';
import { DRIZZLE, type Database } from '../db/drizzle.module';
import { episodes, wordExplanations } from '../db/schema';
import { findWordInSentence, type WordInSentence } from '../translations/word-in-sentence';
import { explanationPrompt } from './explanation-prompt';

// Null when its API key isn't set.
export const EXPLANATION_GENERATOR = Symbol('EXPLANATION_GENERATOR');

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
    @Inject(EXPLANATION_GENERATOR) private readonly generator: TextGenerator | null,
  ) {}

  async findPublishedWord(slug: string, transcriptPosition: number): Promise<WordToExplain> {
    const [episode] = await this.db
      .select({ id: episodes.id, script: episodes.script, words: episodes.words })
      .from(episodes)
      .where(and(eq(episodes.slug, slug), eq(episodes.status, 'published')));

    const wordInSentence = findWordInSentence(episode?.words ?? [], transcriptPosition);
    if (!episode || !wordInSentence) {
      throw new NotFoundException(`No word ${transcriptPosition} in episode ${slug}`);
    }
    return { episodeId: episode.id, script: episode.script, transcriptPosition, wordInSentence };
  }

  /** The saved explanation, or a new one from the model, saved for next time. */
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

    // Reported here: Nest doesn't log the 502 or its cause, and Sentry ignores it.
    const explanation = await this.askModel(wordToExplain).catch((error) => {
      this.logger.error('The model failed to explain a word', error);
      Sentry.captureException(error);
      throw new BadGatewayException('The word could not be explained');
    });

    // Two readers can click the same new word at once. The first one saved is kept.
    await this.db
      .insert(wordExplanations)
      .values({ episodeId, transcriptPosition, explanation })
      .onConflictDoNothing();

    return explanation;
  }

  private async askModel({ script, wordInSentence }: WordToExplain): Promise<string> {
    if (!this.generator) throw new Error("The explanation model's API key is not set");

    const explanation = await this.generator.generate(explanationPrompt(script, wordInSentence));
    // Saved, an empty answer would stay empty for every reader.
    if (explanation === '') throw new Error('The model sent back nothing');

    return explanation;
  }
}
