import { Inject, Injectable } from '@nestjs/common';
import { and, eq } from 'drizzle-orm';

import { DRIZZLE, type Database } from '../db/drizzle.module';
import { wordTranslations } from '../db/schema';
import { DeepLClient } from './deepl.client';
import type { WordInSentence } from './word-in-sentence';

// "urnas," becomes "urnas". The same rule as the word shown in the web app's panel.
function withoutPunctuation(word: string) {
  return word.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}%]+$/gu, '');
}

@Injectable()
export class TranslationsService {
  constructor(
    @Inject(DRIZZLE) private readonly db: Database,
    private readonly deepl: DeepLClient,
  ) {}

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

    const translation = await this.deepl.translateWord(withoutPunctuation(word), sentence);

    // Two readers can click the same new word at once. The first one saved is kept.
    await this.db
      .insert(wordTranslations)
      .values({ sentence, wordPosition, translation })
      .onConflictDoNothing();

    return translation;
  }
}
