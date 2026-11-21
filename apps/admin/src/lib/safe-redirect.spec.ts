import { describe, expect, it } from 'vitest';

import { safeRedirect } from './safe-redirect';

describe('safeRedirect', () => {
  it('keeps a path on this site', () => {
    expect(safeRedirect('/episodes/3?tab=script')).toBe('/episodes/3?tab=script');
  });

  it.each([undefined, 'https://evil.example', '//evil.example', 'episodes'])(
    'falls back to the episodes list for %s',
    (redirect) => {
      expect(safeRedirect(redirect)).toBe('/episodes');
    },
  );
});
