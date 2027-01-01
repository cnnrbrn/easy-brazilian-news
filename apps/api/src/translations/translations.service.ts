import { BadGatewayException, Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';
import * as Sentry from '@sentry/nestjs';
import { and, eq } from 'drizzle-orm';

import { DRIZZLE, type Database } from '../db/drizzle.module';
import { episodes, wordTranslations } from '../db/schema';
import { DeepLClient } from './deepl.client';
import { findWordInSentence, type WordInSentence } from './word-in-sentence';

// "urnas," becomes "urnas". The same rule as the word shown in the web app's panel.
function withoutPunctuation(word: string) {
  return word.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}%]+$/gu, '');
}

@Injectable()
export class TranslationsService {
  private readonly logger = new Logger('Translations');

  constructor(
    @Inject(DRIZZLE) private readonly db: Database,
    private readonly deepl: DeepLClient,
  ) {}

  async findPublishedWord(slug: string, transcriptPosition: number): Promise<WordInSentence> {
    const [episode] = await this.db
      .select({ words: episodes.words })
      .from(episodes)
      .where(and(eq(episodes.slug, slug), eq(episodes.status, 'published')));

    const wordInSentence = findWordInSentence(episode?.words ?? [], transcriptPosition);
    if (!wordInSentence) {
      throw new NotFoundException(`No word ${transcriptPosition} in episode ${slug}`);
    }
    return wordInSentence;
  }

  /** The saved translation, or a new one from DeepL, saved for next time. */
  async findOrTranslate({ word, sentence, wordPosition }: WordInSentence): Promise<string> {
    const [saved] = await this.db
      .select({ translation: wordTranslations.translation })
      .from(wordTranslations)
      .where(
        and(
          eq(wordTranslations.sentence, sentence),
          eq(wordTranslations.wordPosition, wordPosition),
        ),
      );
    if (saved) return saved.translation;

    // Reported here: Nest doesn't log the 502 or its cause, and Sentry ignores it.
    const translation = await this.deepl
      .translateWord(withoutPunctuation(word), sentence)
      .catch((error) => {
        this.logger.error('DeepL failed to translate a word', error);
        Sentry.captureException(error);
        throw new BadGatewayException('DeepL failed to translate the word');
      });

    // Two readers can click the same new word at once. The first one saved is kept.
    await this.db
      .insert(wordTranslations)
      .values({ sentence, wordPosition, translation })
      .onConflictDoNothing();

    return translation;
  }
}
