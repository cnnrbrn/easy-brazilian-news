import { describe, expect, it } from 'vitest';

import { prefixOf, swapPrefix } from './youtube-title';

describe('prefixOf', () => {
  it('finds the prefix a saved title starts with', () => {
    expect(prefixOf('Slow Portuguese News: Rain and Elections')).toBe('Slow Portuguese News');
  });

  it('falls back to the first prefix', () => {
    expect(prefixOf('')).toBe('Slow Brazilian Portuguese News');
  });
});

describe('swapPrefix', () => {
  it('replaces the prefix before the colon', () => {
    expect(
      swapPrefix(
        'Slow Portuguese News: Rain',
        'Slow Portuguese News',
        'Portuguese Listening Practice',
      ),
    ).toBe('Portuguese Listening Practice: Rain');
  });

  it('leaves a title the admin rewrote alone', () => {
    expect(
      swapPrefix('Rain in Brazil', 'Slow Portuguese News', 'Slow Brazilian Portuguese News'),
    ).toBe('Rain in Brazil');
  });
});
