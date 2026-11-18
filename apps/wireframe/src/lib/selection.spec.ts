import { describe, expect, it } from 'vitest';

import { hasLaterWordInSentence, selectionAfterTap } from './selection';

// Two sentences: words 0-3, then words 4-6.
const words = [0, 0, 0, 0, 1, 1, 1].map((sentenceIndex) => ({ sentenceIndex }));

describe('selectionAfterTap', () => {
  it('selects the tapped word when nothing is selected', () => {
    expect(selectionAfterTap(null, 2, words)).toEqual({ start: 2, end: 2 });
  });

  it('makes a phrase from a selected word and a later word in the same sentence', () => {
    expect(selectionAfterTap({ start: 1, end: 1 }, 3, words)).toEqual({ start: 1, end: 3 });
  });

  it('starts again on an earlier word, the same word, or another sentence', () => {
    const selected = { start: 2, end: 2 };

    expect(selectionAfterTap(selected, 1, words)).toEqual({ start: 1, end: 1 });
    expect(selectionAfterTap(selected, 2, words)).toEqual({ start: 2, end: 2 });
    expect(selectionAfterTap(selected, 5, words)).toEqual({ start: 5, end: 5 });
  });

  it('starts again after a phrase, instead of making it longer', () => {
    expect(selectionAfterTap({ start: 0, end: 2 }, 3, words)).toEqual({ start: 3, end: 3 });
  });
});

describe('hasLaterWordInSentence', () => {
  it('is false for the last word of a sentence', () => {
    expect(hasLaterWordInSentence(2, words)).toBe(true);
    expect(hasLaterWordInSentence(3, words)).toBe(false);
    expect(hasLaterWordInSentence(6, words)).toBe(false);
  });
});
