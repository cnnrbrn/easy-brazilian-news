import type { PublicEpisode } from '@ebn/contracts';

// Coral leads, as on the Paper covers.
const coverColours = [
  'bg-cover-coral',
  'bg-cover-blue',
  'bg-cover-jade',
  'bg-cover-pink',
  'bg-cover-sand',
];

export const tagDate = new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC' });
const dayInMs = 24 * 60 * 60 * 1000;

// From the date, so an episode's cover is the same colour on every page and never changes.
export function coverColour(date: string) {
  const day = Math.floor(Date.parse(date) / dayInMs);
  return coverColours[day % coverColours.length];
}

type EpisodeCoverProps = {
  episode: PublicEpisode;
  size: 'large' | 'small';
};

export function EpisodeCover({ episode, size }: EpisodeCoverProps) {
  const isLarge = size === 'large';
  // Before the audio exists there are no title words, so it falls back to the episode title.
  const title = episode.storyTitles[0] ?? episode.title;

  return (
    // Navy text on every colour field, in dark mode too, where only the edge goes.
    <div
      className={`flex aspect-video w-full overflow-clip rounded-md border border-cover-edge text-[#10214A] dark:border-transparent ${coverColour(episode.date)}`}
    >
      <div
        className={`flex w-1/2 flex-col justify-between py-4.5 pl-5 ${isLarge ? 'lg:py-xl lg:pl-9' : ''}`}
      >
        <p
          className={`font-brand text-[30px]/[28px] font-bold uppercase ${isLarge ? 'lg:text-[64px]/[58px]' : ''}`}
        >
          {title}
        </p>
        <p
          className={`self-start rounded-sm bg-[#10214A] px-1.75 py-0.75 font-brand text-[13px]/[16px] font-semibold text-[#FFFFFF] uppercase ${isLarge ? 'lg:rounded-[4px] lg:px-3 lg:py-1.5 lg:text-[22px]/[26px]' : ''}`}
        >
          <time dateTime={episode.date}>{tagDate.format(new Date(episode.date))}</time>
        </p>
      </div>
    </div>
  );
}
