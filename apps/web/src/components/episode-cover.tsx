import { coverColourFor, type CoverColour, type PublicEpisode, youtubeId } from '@ebn/contracts';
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
  const [thumbnailFailed, setThumbnailFailed] = useState(false);
  const videoId = episode.youtubeUrl ? youtubeId(episode.youtubeUrl) : null;
  const isLarge = size === 'large';

  // The YouTube thumbnail, through our own domain (ADR 0008). The cover below is the fallback.
  if (videoId && !thumbnailFailed) {
    return (
      <img
        src={youtubeThumbnailPath(videoId, 'webp')}
        // The episode title is in the text next to every cover, so the image adds nothing to read.
        alt=""
        width={1280}
        height={720}
        // Large covers top their page and are its largest paint, so they load first. Small ones are
        // in the list below, so they wait until scrolled near.
        fetchPriority={isLarge ? 'high' : undefined}
        loading={isLarge ? undefined : 'lazy'}
        className="aspect-video w-full rounded-md border border-cover-edge object-cover dark:border-transparent"
        onError={() => setThumbnailFailed(true)}
        // The server-rendered image can fail before React attaches onError, so check once on mount.
        ref={(image) => {
          if (image?.complete && image.naturalWidth === 0) setThumbnailFailed(true);
        }}
      />
    );
  }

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
