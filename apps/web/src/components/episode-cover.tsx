import { coverColourFor, type CoverColour, type PublicEpisode } from '@ebn/contracts';

// Whole class names written out, so Tailwind finds them in the source.
const coverClassNames: Record<CoverColour, string> = {
  coral: 'bg-cover-coral',
  blue: 'bg-cover-blue',
  jade: 'bg-cover-jade',
  pink: 'bg-cover-pink',
  sand: 'bg-cover-sand',
};

export const tagDate = new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC' });

// Same colour as the episode's YouTube thumbnail, which the API picks the same way.
export function coverColour(date: string) {
  return coverClassNames[coverColourFor(date)];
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
