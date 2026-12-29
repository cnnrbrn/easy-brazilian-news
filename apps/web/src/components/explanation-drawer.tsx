import { type ReactNode, type Ref, useId } from 'react';

import { SelectedWord } from './selected-word';

type ExplanationDrawerProps = {
  // The page opens it with show() when a word is tapped.
  ref: Ref<HTMLDialogElement>;
  selectedWord: string | null;
  message: ReactNode;
  explanation: ReactNode;
  onPlayFromHere: () => void;
  onClose: () => void;
};

// Phone and tablet only; desktop has ExplanationPanel.
// closedby="closerequest": Escape, or Back on Android, closes it. A tap on the page doesn't.
// The maximum height keeps Close on the screen when a phone is held sideways.
export function ExplanationDrawer({
  ref,
  selectedWord,
  message,
  explanation,
  onPlayFromHere,
  onClose,
}: ExplanationDrawerProps) {
  const headingId = useId();

  return (
    <dialog
      ref={ref}
      aria-labelledby={headingId}
      closedby="closerequest"
      className="fixed top-auto bottom-0 z-10 max-h-[80dvh] w-full max-w-none overflow-y-auto rounded-t-[16px] border-t border-line bg-bg text-text shadow-[0_-8px_24px_#10214A1F] lg:hidden dark:bg-surface"
    >
      <div aria-live="polite" className="flex flex-col gap-3 px-5 pt-sm pb-xl md:px-10">
        <div aria-hidden="true" className="mx-auto h-1 w-9 rounded-[2px] bg-line" />
        <div className="flex items-center justify-between">
          <h2
            id={headingId}
            className="text-[13px]/[16px] font-semibold tracking-caps text-link uppercase"
          >
            Explanation
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-11 cursor-pointer items-center rounded-md border border-line px-md text-[15px]/[20px] font-medium"
          >
            Close
          </button>
        </div>
        {selectedWord !== null && (
          <SelectedWord
            word={selectedWord}
            message={message}
            explanation={explanation}
            onPlayFromHere={onPlayFromHere}
          />
        )}
      </div>
    </dialog>
  );
}
