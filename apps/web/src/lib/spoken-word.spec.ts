import type { Word } from '@ebn/contracts';
import { describe, expect, it } from 'vitest';

import { spokenWordIndex } from './spoken-word';

function word(text: string, start: number, end: number): Word {
  return { text, start, end };
}

// A pause between "chove" and "no", as after a sentence.
const words = [word('Hoje', 0.5, 0.9), word('chove', 1.0, 1.4), word('no', 2.5, 2.6)];

describe('spokenWordIndex', () => {
  it('finds no word before the first one starts', () => {
    expect(spokenWordIndex(words, 0)).toBeNull();
  });

  it('keeps the last word through the pause after it', () => {
    expect(spokenWordIndex(words, 2.0)).toBe(1);
  });
});
