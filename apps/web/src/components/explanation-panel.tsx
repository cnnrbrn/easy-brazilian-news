import type { ReactNode } from 'react';

import { SelectedWord } from './selected-word';

type ExplanationPanelProps = {
  // The word the reader clicked, or null before the first click.
  selectedWord: string | null;
  message: ReactNode;
  onPlayFromHere: () => void;
};

// Desktop only. It sticks while the transcript scrolls, so a clicked word always shows here.
// aria-live reads the new word out to screen readers.
export function ExplanationPanel({ selectedWord, message, onPlayFromHere }: ExplanationPanelProps) {
  const isEmpty = selectedWord === null;

  return (
    <aside
      aria-live="polite"
      className={`sticky top-10 flex flex-col gap-3 rounded-md border border-line p-lg max-lg:hidden ${isEmpty ? '' : 'border-t-[3px] border-t-link'}`}
    >
      <h2
        className={`text-[13px]/[16px] font-semibold tracking-caps uppercase ${isEmpty ? 'text-muted' : 'text-link'}`}
      >
        Explanation
      </h2>
      {isEmpty ? (
        <p className="text-[15px]/[22px] text-muted">
          Click a word in the transcript, then play the video from there.
        </p>
      ) : (
        <SelectedWord word={selectedWord} message={message} onPlayFromHere={onPlayFromHere} />
      )}
    </aside>
  );
}
