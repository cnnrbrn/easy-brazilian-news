import { type ReactNode, type Ref, useId } from 'react';

import { SelectedWord } from './selected-word';

type ExplanationDrawerProps = {
  // The page opens it with show() when a word is tapped.
  ref: Ref<HTMLDialogElement>;
  selectedWord: string | null;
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
      className="fixed top-auto bottom-0 z-10 w-full max-w-none rounded-t-[16px] bg-drawer shadow-[0_-12px_32px_#10214A47] lg:hidden dark:shadow-[0_-12px_32px_#00000099]"
    >
      {/* `dark` gives everything inside the dark colours in both themes. Not on the <dialog>: its
          background follows the page's theme. */}
      <div className="dark max-h-[80dvh] overflow-y-auto rounded-t-[16px] border-t-[3px] border-link text-text">
        {/* Lighter greys and lines than the dark page's. On its own <div>, or `dark` would win. */}
        <div
          aria-live="polite"
          className="flex flex-col gap-3 px-5 pt-sm pb-xl [--color-line:var(--color-drawer-line)] [--color-muted:var(--color-drawer-muted)] md:px-10 [&_button]:border-drawer-button"
        >
          <div aria-hidden="true" className="mx-auto h-1 w-9 rounded-[2px] bg-drawer-button" />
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
              className="flex h-11 cursor-pointer items-center rounded-md border px-md text-[15px]/[20px] font-medium"
            >
              Close
            </button>
          </div>
          {selectedWord !== null && (
            <SelectedWord
              word={selectedWord}
              explanation={explanation}
              onPlayFromHere={onPlayFromHere}
            />
          )}
        </div>
      </div>
    </dialog>
  );
}
