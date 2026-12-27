import { describe, expect, it } from 'vitest';

import { withoutPunctuation } from './without-punctuation';

describe('withoutPunctuation', () => {
  it.each([
    ['urnas,', 'urnas'],
    ['“água”.', 'água'],
    ['segunda-feira.', 'segunda-feira'],
    ['50%,', '50%'],
  ])('turns %s into %s', (word, expected) => {
    expect(withoutPunctuation(word)).toBe(expected);
  });
});
