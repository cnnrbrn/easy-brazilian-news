export const DAILY_LIMITS = {
  loggedOut: { glosses: 20, contexts: 5 },
  loggedIn: { glosses: 100, contexts: 30 },
} as const;

export type Visitor = keyof typeof DAILY_LIMITS;

type Counts = { glosses: number; contexts: number };

// Logged out and logged in are counted apart, as the real site counts per IP and per user.
export type Usage = { day: string; loggedOut: Counts; loggedIn: Counts };

export type TapResult = { usage: Usage; glossAllowed: boolean; contextAllowed: boolean };

export function freshUsage(day: string): Usage {
  return { day, loggedOut: { glosses: 0, contexts: 0 }, loggedIn: { glosses: 0, contexts: 0 } };
}

// The local date, so "more tomorrow" means the learner's tomorrow.
export function todayKey(date = new Date()): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

// One click or selection. Every tap counts, so the count is predictable.
// The gloss is checked first: with no gloss left, there is no context translation either.
export function spendTap(usage: Usage, visitor: Visitor, today: string): TapResult {
  const todaysUsage = usage.day === today ? usage : freshUsage(today);
  const counts = todaysUsage[visitor];
  const limits = DAILY_LIMITS[visitor];

  const glossAllowed = counts.glosses < limits.glosses;
  const contextAllowed = glossAllowed && counts.contexts < limits.contexts;

  const newCounts = { ...counts };
  if (glossAllowed) newCounts.glosses += 1;
  if (contextAllowed) newCounts.contexts += 1;

  return { usage: { ...todaysUsage, [visitor]: newCounts }, glossAllowed, contextAllowed };
}
