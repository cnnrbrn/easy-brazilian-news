import { describe, expect, it } from 'vitest';

import { safeRedirectPath } from './safe-redirect-path';

describe('safeRedirectPath', () => {
  it('keeps paths on this site, with their search and hash', () => {
    expect(safeRedirectPath('/')).toBe('/');
    expect(safeRedirectPath('/episodes/two-days-off')).toBe('/episodes/two-days-off');
    expect(safeRedirectPath('/episodes?page=2#list')).toBe('/episodes?page=2#list');
  });

  it('returns null for anything that would leave the site', () => {
    expect(safeRedirectPath('https://evil.com')).toBeNull();
    expect(safeRedirectPath('//evil.com')).toBeNull();
    expect(safeRedirectPath('/\\evil.com')).toBeNull();
    expect(safeRedirectPath('/\t/evil.com')).toBeNull();
    expect(safeRedirectPath('javascript:alert(1)')).toBeNull();
  });

  it('returns null instead of throwing for an address that cannot be parsed', () => {
    expect(safeRedirectPath('//[')).toBeNull();
  });

  it('returns null when there is no path', () => {
    expect(safeRedirectPath(undefined)).toBeNull();
    expect(safeRedirectPath('')).toBeNull();
    expect(safeRedirectPath(42)).toBeNull();
  });
});
