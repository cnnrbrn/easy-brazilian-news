import type { Word } from '@ebn/contracts';
import { describe, expect, it } from 'vitest';

import { countLongBlocks, splitIntoScreens } from '@/lib/line-breaks';

// 49 letters plus the space makes each word 50 characters, against a limit of 200.
function fiftyCharacterWords(count: number): Word[] {
  return Array.from({ length: count }, (_, index) => ({
    text: 'x'.repeat(49),
    start: index,
    end: index + 1,
  }));
}

describe('countLongBlocks', () => {
  it('counts a long block that is not the last one', () => {
    // Blocks of 250 and 50. Counting the break word in the next block would give 200 and 100.
    expect(countLongBlocks(fiftyCharacterWords(6), new Set([4]))).toBe(1);
  });

  it('allows a block exactly at the limit', () => {
    expect(countLongBlocks(fiftyCharacterWords(4), new Set())).toBe(0);
  });

  it('counts every long block', () => {
    expect(countLongBlocks(fiftyCharacterWords(10), new Set([4]))).toBe(2);
  });
});

describe('splitIntoScreens', () => {
  const words: Word[] = [
    { text: 'Olá.', start: 0, end: 0.4 },
    { text: 'Choveu', start: 1, end: 1.5 },
    { text: 'muito', start: 1.5, end: 2 },
    { text: 'hoje.', start: 2, end: 2.6 },
  ];

  it('ends a screen at each line break and at the last word', () => {
    const screens = splitIntoScreens(words, new Set([0]));

    expect(screens.map((screen) => screen.firstIndex)).toEqual([0, 1]);
    expect(screens.map((screen) => screen.words.length)).toEqual([1, 3]);
  });

  it("times each screen from its first word's start to its last word's end", () => {
    const screens = splitIntoScreens(words, new Set([0]));

    expect(screens.map((screen) => screen.seconds)).toEqual([0.4, 1.6]);
  });

  it('marks a screen under a second as very short', () => {
    const screens = splitIntoScreens(words, new Set([0]));

    expect(screens.map((screen) => screen.isVeryShort)).toEqual([true, false]);
  });
});
