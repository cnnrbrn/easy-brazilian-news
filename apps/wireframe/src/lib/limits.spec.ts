import { describe, expect, it } from 'vitest';

import { freshUsage, spendTap, type TapResult, type Usage, type Visitor } from './limits';

const today = '2026-11-14';

function tapTimes(times: number, visitor: Visitor, usage: Usage = freshUsage(today)): TapResult {
  let result: TapResult = { usage, glossAllowed: true, contextAllowed: true };
  for (let tap = 0; tap < times; tap += 1) {
    result = spendTap(result.usage, visitor, today);
  }
  return result;
}

describe('spendTap', () => {
  it('gives a logged-out learner 5 context translations', () => {
    expect(tapTimes(5, 'loggedOut').contextAllowed).toBe(true);

    const sixth = tapTimes(6, 'loggedOut');
    expect(sixth.contextAllowed).toBe(false);
    expect(sixth.glossAllowed).toBe(true);
  });

  it('gives a logged-out learner 20 glosses, then nothing', () => {
    expect(tapTimes(20, 'loggedOut').glossAllowed).toBe(true);

    const twentyFirst = tapTimes(21, 'loggedOut');
    expect(twentyFirst.glossAllowed).toBe(false);
    expect(twentyFirst.contextAllowed).toBe(false);
  });

  it("doesn't count taps past the limit", () => {
    expect(tapTimes(30, 'loggedOut').usage.loggedOut).toEqual({ glosses: 20, contexts: 5 });
  });

  it('gives a logged-in learner 30 context translations and 100 glosses', () => {
    expect(tapTimes(30, 'loggedIn').contextAllowed).toBe(true);
    expect(tapTimes(31, 'loggedIn').contextAllowed).toBe(false);
    expect(tapTimes(100, 'loggedIn').glossAllowed).toBe(true);
    expect(tapTimes(101, 'loggedIn').glossAllowed).toBe(false);
  });

  it('starts a logged-in learner at zero after using up the logged-out limit', () => {
    const usedUp = tapTimes(21, 'loggedOut').usage;
    const afterLogin = spendTap(usedUp, 'loggedIn', today);

    expect(afterLogin.contextAllowed).toBe(true);
    expect(afterLogin.usage.loggedIn).toEqual({ glosses: 1, contexts: 1 });
  });

  it('starts again the next day', () => {
    const yesterday = tapTimes(21, 'loggedOut').usage;
    const nextDay = spendTap(yesterday, 'loggedOut', '2026-11-15');

    expect(nextDay.contextAllowed).toBe(true);
    expect(nextDay.usage).toEqual({
      day: '2026-11-15',
      loggedOut: { glosses: 1, contexts: 1 },
      loggedIn: { glosses: 0, contexts: 0 },
    });
  });
});
