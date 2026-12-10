import type { PublicEpisode } from '@ebn/contracts';
import { describe, expect, it } from 'vitest';

import { groupByMonth } from './group-by-month';

function episode(date: string): PublicEpisode {
  return {
    date,
    title: date,
    slug: date,
    summary: null,
    youtubeUrl: null,
    audioDurationSecs: null,
    coverColour: 'coral',
    storyTitles: [],
  };
}

describe('groupByMonth', () => {
  it('groups newest-first episodes by month, keeping their order', () => {
    const groups = groupByMonth([
      episode('2026-11-11'),
      episode('2026-11-04'),
      episode('2026-10-30'),
    ]);

    expect(groups.map((group) => group.label)).toEqual(['November 2026', 'October 2026']);
    expect(groups[0]?.episodes.map((item) => item.date)).toEqual(['2026-11-11', '2026-11-04']);
  });

  it('puts the 1st of a month in that month, not the one before', () => {
    expect(groupByMonth([episode('2026-11-01')])[0]?.label).toBe('November 2026');
  });
});
