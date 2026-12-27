import { withoutPunctuation } from '../lib/without-punctuation';

type ExplanationPanelProps = {
  // The word the reader clicked, or null before the first click.
  selectedWord: string | null;
  onPlayFromHere: () => void;
};

// Desktop only. It sticks while the transcript scrolls, so a clicked word always shows here.
// aria-live reads the new word out to screen readers.
export function ExplanationPanel({ selectedWord, onPlayFromHere }: ExplanationPanelProps) {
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
        <>
          <p className="font-heading text-xl/xl font-semibold" lang="pt-BR">
            {withoutPunctuation(selectedWord)}
          </p>
          <button
            type="button"
            onClick={onPlayFromHere}
            className="flex h-11 cursor-pointer items-center justify-center gap-sm rounded-md border border-line text-[15px]/[20px] font-medium"
          >
            <svg viewBox="0 0 12 12" aria-hidden="true" className="size-3 shrink-0">
              <path d="M2 1 L11 6 L2 11 Z" fill="currentColor" />
            </svg>
            Play from here
          </button>
        </>
      )}
    </aside>
  );
}
