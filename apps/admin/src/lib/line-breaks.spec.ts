import type { Word } from '@ebn/contracts';
import { describe, expect, it } from 'vitest';

import { countLongBlocks } from '@/lib/line-breaks';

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
