import type { PublicEpisode } from '@ebn/contracts';

export type MonthGroup = { key: string; label: string; episodes: PublicEpisode[] };

const monthLabel = new Intl.DateTimeFormat('en-GB', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

// The list is already newest first, so each month's episodes stay in order.
export function groupByMonth(episodes: PublicEpisode[]): MonthGroup[] {
  const groups: MonthGroup[] = [];

  for (const episode of episodes) {
    const key = episode.date.slice(0, 7); // '2026-11'
    const current = groups.at(-1);

    if (current && current.key === key) {
      current.episodes.push(episode);
    } else {
      groups.push({ key, label: monthLabel.format(new Date(episode.date)), episodes: [episode] });
    }
  }

  return groups;
}
