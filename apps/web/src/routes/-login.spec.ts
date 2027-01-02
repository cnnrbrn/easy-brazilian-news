import { describe, expect, it } from 'vitest';

import { getRouter } from '../router';

// Through the router, not validateSearch alone: the router merges its result over the raw search.
function searchFor(redirect: string) {
  const matches = getRouter().matchRoutes('/login', { redirect });
  return matches.at(-1)?.search;
}

describe('/login?redirect=', () => {
  it('keeps a path on this site', () => {
    expect(searchFor('/episodes?page=2')).toEqual({ redirect: '/episodes?page=2' });
  });

  it('drops an address on another site', () => {
    expect(searchFor('https://evil.com')).toEqual({ redirect: undefined });
  });
});
