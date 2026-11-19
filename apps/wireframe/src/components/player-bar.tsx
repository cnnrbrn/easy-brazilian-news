import type { FakePlayer } from '../hooks/use-fake-player';
import { classNames, formatTime } from '../lib/format';
import { ChevronUpIcon, PauseIcon, PlayIcon } from './icons';

type PlayerBarProps = {
  player: FakePlayer;
  onShowVideo: () => void;
  className?: string;
};

const barButton = 'flex h-8 items-center gap-1.5 rounded-md border border-line px-2.5 text-sm/4.5';

// Controls the video once it has scrolled away, so the transcript gets the screen.
export function PlayerBar({ player, onShowVideo, className }: PlayerBarProps) {
  const progress = player.durationMs === 0 ? 0 : player.currentMs / player.durationMs;

  return (
    <div className={classNames('overflow-hidden bg-white', className)}>
      <div className="h-0.75 bg-line-soft">
        <div className="h-full bg-ink" style={{ width: `${progress * 100}%` }} />
      </div>
      <div className="flex h-14 items-center gap-3 pr-3 pl-2">
        <button
          type="button"
          onClick={player.toggle}
          aria-label={player.isPlaying ? 'Pause' : 'Play'}
          className="flex size-11 shrink-0 items-center justify-center"
        >
          {player.isPlaying ? <PauseIcon size={18} /> : <PlayIcon size={18} />}
        </button>
        <span className="grow text-sm/4.5 text-muted tabular-nums">
          {formatTime(player.currentMs)} / {formatTime(player.durationMs)}
        </span>
        <button
          type="button"
          onClick={player.nextSpeed}
          aria-label={`Speed ${player.speed}×. Change speed`}
          className={`${barButton} font-medium tabular-nums`}
        >
          {player.speed}×
        </button>
        <button type="button" onClick={onShowVideo} className={`${barButton} font-medium`}>
          <ChevronUpIcon />
          <span className="lg:hidden">Show video</span>
          <span className="max-lg:hidden">Video</span>
        </button>
      </div>
    </div>
  );
}
