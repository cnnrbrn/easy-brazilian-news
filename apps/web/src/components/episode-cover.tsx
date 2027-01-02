import { type CoverColour, type PublicEpisode, youtubeId } from '@ebn/contracts';
import { useState } from 'react';

import { youtubeThumbnailPath } from '../lib/youtube-thumbnail';

// Whole class names written out, so Tailwind finds them in the source.
const coverClassNames: Record<CoverColour, string> = {
  coral: 'bg-cover-coral',
  blue: 'bg-cover-blue',
  jade: 'bg-cover-jade',
  pink: 'bg-cover-pink',
  sand: 'bg-cover-sand',
};

// How wide each cover shows, so the browser can pick a file before it has the CSS.
// Phones are told 8px less than the real width: at 1.75x a 370px cover needs 648px, and this lets
// them take the 640px file.
const coverSizes = {
  large: '(min-width: 1024px) 744px, (min-width: 768px) calc(100vw - 80px), calc(100vw - 48px)',
  small:
    '(min-width: 1024px) 352px, (min-width: 768px) calc(50vw - 56px), (min-width: 640px) calc(50vw - 36px), calc(100vw - 48px)',
  thumbnail: '(min-width: 640px) 160px, 112px',
};

const tagDate = new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC' });

// The colour saved on the episode, the same one its YouTube thumbnail was drawn in.
function coverColour(episode: PublicEpisode) {
  return coverClassNames[episode.coverColour];
}

type EpisodeCoverProps = {
  episode: PublicEpisode;
  size: 'large' | 'small' | 'thumbnail';
  // Fills the top of a card on phones and tablets, so the card draws the corners and sides.
  isInCard?: boolean;
};

export function EpisodeCover({ episode, size, isInCard = false }: EpisodeCoverProps) {
  const [thumbnailFailed, setThumbnailFailed] = useState(false);
  const videoId = episode.youtubeUrl ? youtubeId(episode.youtubeUrl) : null;
  const isLarge = size === 'large';
  const inCardClassNames = isInCard
    ? 'max-lg:rounded-none max-lg:border-x-0 max-lg:border-t-0'
    : '';

  // The YouTube thumbnail, through our own domain (ADR 0008). The cover below is the fallback.
  if (videoId && !thumbnailFailed) {
    return (
      <img
        src={youtubeThumbnailPath(videoId, 'webp')}
        srcSet={`${youtubeThumbnailPath(videoId, 'webp', 'small')} 640w, ${youtubeThumbnailPath(videoId, 'webp')} 1280w`}
        sizes={coverSizes[size]}
        // The episode title is in the text next to every cover, so the image adds nothing to read.
        alt=""
        width={1280}
        height={720}
        // Large covers top their page and are its largest paint, so they load first. Small ones are
        // in the list below, so they wait until scrolled near.
        fetchPriority={isLarge ? 'high' : undefined}
        loading={isLarge ? undefined : 'lazy'}
        className={`aspect-video w-full rounded-md border border-cover-edge object-cover dark:border-transparent ${inCardClassNames}`}
        onError={() => setThumbnailFailed(true)}
        // The server-rendered image can fail before React attaches onError, so check once on mount.
        ref={(image) => {
          if (image?.complete && image.naturalWidth === 0) setThumbnailFailed(true);
        }}
      />
    );
  }

  // Too small for the title, so only the episode's colour.
  if (size === 'thumbnail') {
    return (
      <div
        className={`aspect-video w-full rounded-md border border-cover-edge dark:border-transparent ${coverColour(episode)}`}
      />
    );
  }

  // Before the audio exists there are no title words, so it falls back to the episode title.
  const title = episode.storyTitles[0] ?? episode.title;

  return (
    // Navy text on every colour field, in dark mode too, where only the edge goes.
    <div
      className={`flex aspect-video w-full overflow-clip rounded-md border border-cover-edge text-[#10214A] dark:border-transparent ${coverColour(episode)} ${inCardClassNames}`}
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
