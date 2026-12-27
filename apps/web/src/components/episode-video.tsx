import { type PublicEpisode, youtubeId } from '@ebn/contracts';
import { useEffect, useEffectEvent, useImperativeHandle, useRef, useState, type Ref } from 'react';

import { formatMinutes } from '../lib/format';
import { loadYouTubeApi, type YouTubePlayer } from '../lib/youtube-api';
import { EpisodeCover } from './episode-cover';

// What "Play from here" in the explanation panel calls.
export type EpisodeVideoHandle = {
  seekTo: (seconds: number) => void;
};

type EpisodeVideoProps = {
  episode: PublicEpisode;
  ref?: Ref<EpisodeVideoHandle>;
  // Called 20 times a second while playing, so the transcript can follow the spoken word.
  onTimeUpdate?: (seconds: number) => void;
};

// The cover shows until Play is pressed, so YouTube's script and cookies only load for people who watch.
export function EpisodeVideo({ episode, ref, onTimeUpdate }: EpisodeVideoProps) {
  const [isStarted, setIsStarted] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  // Set once the player is ready: before that, YouTube's player has no seekTo.
  const playerRef = useRef<YouTubePlayer | null>(null);
  const startAtRef = useRef(0);
  const videoId = episode.youtubeUrl ? youtubeId(episode.youtubeUrl) : null;

  // Always calls the latest onTimeUpdate without restarting the player when it changes.
  const reportTime = useEffectEvent((seconds: number) => onTimeUpdate?.(seconds));

  useImperativeHandle(ref, () => ({
    seekTo(seconds) {
      const player = playerRef.current;
      if (player) {
        player.seekTo(seconds, true);
        player.playVideo();
        return;
      }
      // Still showing the cover, or still loading: start the player there.
      startAtRef.current = seconds;
      setIsStarted(true);
    },
  }));

  useEffect(() => {
    const container = containerRef.current;
    if (!isStarted || !videoId || !container) return;

    let isCancelled = false;
    let timer: ReturnType<typeof setInterval> | undefined;
    let createdPlayer: YouTubePlayer | undefined;

    void loadYouTubeApi().then((YT) => {
      if (isCancelled) return;

      // YouTube replaces the element it's given with its iframe, so it gets one React doesn't own.
      const target = document.createElement('div');
      container.append(target);

      createdPlayer = new YT.Player(target, {
        host: 'https://www.youtube-nocookie.com',
        videoId,
        playerVars: { playsinline: 1, rel: 0 },
        events: {
          onReady: ({ target: player }) => {
            playerRef.current = player;
            if (startAtRef.current > 0) player.seekTo(startAtRef.current, true);
            player.playVideo();
          },
          onStateChange: ({ data, target: player }) => {
            clearInterval(timer);
            // YouTube has no time event, so the time is read while the video plays.
            if (data === YT.PlayerState.PLAYING) {
              // Every 50ms: at 250ms the highlight lagged the voice by up to a quarter second.
              // Cheap, because the page only re-renders when the word changes.
              timer = setInterval(() => reportTime(player.getCurrentTime()), 50);
            }
          },
        },
      });
    });

    return () => {
      isCancelled = true;
      clearInterval(timer);
      createdPlayer?.destroy();
      playerRef.current = null;
      container.replaceChildren();
    };
  }, [isStarted, videoId]);

  if (isStarted) {
    return (
      <div
        ref={containerRef}
        className="aspect-video w-full overflow-clip rounded-md *:size-full"
      />
    );
  }

  return (
    <div className="relative">
      <EpisodeCover episode={episode} size="large" />
      {videoId && (
        // The whole cover is the button, like a video player. The pill shows it's playable and
        // gives the button its name, "Play · 6 min".
        <button
          type="button"
          onClick={() => setIsStarted(true)}
          className="group absolute inset-0 cursor-pointer rounded-md"
        >
          <span className="absolute right-4 bottom-4 flex h-11 items-center gap-2.5 rounded-md bg-[#10214A] pr-4.5 pl-3.5 text-[15px]/[18px] font-semibold text-[#FFFFFF] group-hover:bg-[#1B3470] lg:right-10 lg:bottom-9">
            <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden className="shrink-0">
              <path d="M6 3.5 L16.5 10 L6 16.5 Z" fill="currentColor" />
            </svg>
            Play
            {episode.audioDurationSecs !== null && ` · ${formatMinutes(episode.audioDurationSecs)}`}
          </span>
        </button>
      )}
    </div>
  );
}
