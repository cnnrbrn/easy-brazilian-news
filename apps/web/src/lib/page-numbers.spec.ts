import { describe, expect, it } from 'vitest';

import { pageNumbers } from './page-numbers';

describe('pageNumbers', () => {
  it('shows the first, last and neighbouring pages, with … for a longer gap', () => {
    expect(pageNumbers(2, 8)).toEqual([1, 2, 3, '…', 8]);
    expect(pageNumbers(5, 10)).toEqual([1, '…', 4, 5, 6, '…', 10]);
  });

  it('shows a single missing page instead of …', () => {
    expect(pageNumbers(4, 8)).toEqual([1, 2, 3, 4, 5, '…', 8]);
  });

  it('handles one page', () => {
    expect(pageNumbers(1, 1)).toEqual([1]);
  });
});
