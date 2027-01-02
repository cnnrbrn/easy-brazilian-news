import { describe, expect, it } from 'vitest';

import { getRouter } from '../../router';

// Through the router, not validateSearch alone: the router merges its result over the raw search.
function loaderDepsFor(search: Record<string, unknown>) {
  const matches = getRouter().matchRoutes('/episodes', search);
  return matches.at(-1)?.loaderDeps;
}

describe('/episodes?page=', () => {
  it('loads the page in the address', () => {
    expect(loaderDepsFor({ page: 2 })).toEqual({ page: 2 });
  });

  it('loads page 1 when the page is not a valid number', () => {
    expect(loaderDepsFor({ page: 'abc' })).toEqual({ page: 1 });
    expect(loaderDepsFor({ page: 0 })).toEqual({ page: 1 });
  });
});
