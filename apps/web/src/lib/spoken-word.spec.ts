import type { Word } from '@ebn/contracts';
import { describe, expect, it } from 'vitest';

import { spokenWordIndex } from './spoken-word';

function word(text: string, start: number, end: number): Word {
  return { text, start, end };
}

// A pause between "chove" and "no", as after a sentence.
const words = [
  word('Hoje', 0.5, 0.9),
  word('chove', 1.0, 1.4),
  word('no', 2.5, 2.6),
  word('Rio', 2.7, 3.0),
  word('de', 3.1, 3.2),
  word('Janeiro.', 3.3, 3.9),
];

describe('spokenWordIndex', () => {
  it('finds no word before the first one starts', () => {
    expect(spokenWordIndex(words, 0)).toBeNull();
  });

  it('finds a word from the moment it starts', () => {
    expect(spokenWordIndex(words, 0.5)).toBe(0);
    expect(spokenWordIndex(words, 2.7)).toBe(3);
  });

  it('keeps the last word through the pause after it', () => {
    expect(spokenWordIndex(words, 2.0)).toBe(1);
  });

  it('keeps the last word after the transcript ends', () => {
    expect(spokenWordIndex(words, 60)).toBe(5);
  });

  it('finds no word in an empty transcript', () => {
    expect(spokenWordIndex([], 1)).toBeNull();
  });
});
