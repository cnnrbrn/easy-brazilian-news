import { describe, expect, it } from 'vitest';

import { nextCoverColour } from './next-cover-colour';

describe('nextCoverColour', () => {
  it('starts with coral when there is no episode yet', () => {
    expect(nextCoverColour(null)).toBe('coral');
  });

  it('takes the next colour in the list', () => {
    expect(nextCoverColour('blue')).toBe('pink');
  });

  it('goes back to coral after sand', () => {
    expect(nextCoverColour('sand')).toBe('coral');
  });
});
