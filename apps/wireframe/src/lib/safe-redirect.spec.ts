import { describe, expect, it } from 'vitest';

import { safeRedirect } from './safe-redirect';

describe('safeRedirect', () => {
  it('keeps a path on this site', () => {
    expect(safeRedirect('/episodes/2026-11-12')).toBe('/episodes/2026-11-12');
  });

  it.each(['https://evil.com', '//evil.com', '/\\evil.com', '', null])(
    'sends %s to the home page',
    (param) => {
      expect(safeRedirect(param)).toBe('/');
    },
  );
});
