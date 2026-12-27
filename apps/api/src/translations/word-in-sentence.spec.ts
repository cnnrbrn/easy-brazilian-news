import type { Word } from '@ebn/contracts';
import { describe, expect, it } from 'vitest';

import { findWordInSentence } from './word-in-sentence';

function toTestWords(text: string, title?: true): Word[] {
  return text.split(' ').map((word, index) => ({
    text: word,
    start: index,
    end: index + 1,
    ...(title && { title }),
  }));
}

describe('findWordInSentence', () => {
  it('returns only the sentence the word is in', () => {
    const words = toTestWords('Oi. O banco fechou hoje. Tchau.');
    expect(findWordInSentence(words, 2)).toEqual({
      word: 'banco',
      sentence: 'O banco fechou hoje.',
      wordPosition: 1,
    });
  });

  it('keeps a title separate from the text after it', () => {
    const words = [...toTestWords('Lula viaja', true), ...toTestWords('Ele foi.')];
    expect(findWordInSentence(words, 0)?.sentence).toBe('Lula viaja');
    expect(findWordInSentence(words, 3)?.sentence).toBe('Ele foi.');
  });
});
