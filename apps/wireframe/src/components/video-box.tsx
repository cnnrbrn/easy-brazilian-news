import { Fragment } from 'react';

import type { Word } from '../data/episodes';
import type { FakePlayer } from '../hooks/use-fake-player';
import { classNames, formatTime } from '../lib/format';
import { PauseIcon, PlayIcon } from './icons';

type VideoBoxProps = {
  player: FakePlayer;
  words: readonly Word[];
  activeIndex: number;
  size?: 'large' | 'small';
  className?: string;
};

// Stands in for the YouTube video: a grey box showing the sentence being read, with the
// spoken word highlighted, as the rendered video does.
export function VideoBox({ player, words, activeIndex, size = 'large', className }: VideoBoxProps) {
  const activeWord = words[activeIndex];
  const sentenceWords = activeWord
    ? words.filter((word) => word.sentenceIndex === activeWord.sentenceIndex)
    : [];

  return (
    <div
      className={classNames(
        'relative flex aspect-video w-full items-center justify-center overflow-hidden bg-box',
        className,
      )}
    >
      {player.hasStarted ? (
        <>
          <p
            onClick={player.toggle}
            className={classNames(
              'pb-10 text-center font-medium',
              size === 'small' ? 'px-4 text-sm/5' : 'px-6 text-lg/7 md:text-2xl/9',
            )}
          >
            {sentenceWords.map((word) => (
              <Fragment key={word.index}>
                <span className={word.index === activeIndex ? 'rounded-sm bg-white' : undefined}>
                  {word.text}
                </span>{' '}
              </Fragment>
            ))}
          </p>
          <div className="absolute inset-x-0 bottom-0 flex items-center gap-3 p-3">
            <button
              type="button"
              onClick={player.toggle}
              aria-label={player.isPlaying ? 'Pause' : 'Play'}
              className="flex size-9 items-center justify-center rounded-full bg-white"
            >
              {player.isPlaying ? <PauseIcon /> : <PlayIcon />}
            </button>
            <span className="text-sm/4.5 font-medium tabular-nums">
              {formatTime(player.currentMs)} / {formatTime(player.durationMs)}
            </span>
          </div>
        </>
      ) : (
        <>
          <button
            type="button"
            onClick={player.toggle}
            aria-label="Play"
            className={classNames(
              'flex items-center justify-center rounded-full bg-white',
              size === 'small' ? 'size-12' : 'size-14 lg:size-18',
            )}
          >
            <PlayIcon size={size === 'small' ? 18 : 24} />
          </button>
          <span className="absolute right-3 bottom-3 rounded-sm bg-white px-1.5 text-xs/5 font-medium tabular-nums">
            {formatTime(player.durationMs)}
          </span>
        </>
      )}
    </div>
  );
}
