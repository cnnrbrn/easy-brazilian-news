import { useLayoutEffect, useRef, useState } from 'react';

type WordGlossProps = {
  // Null while the translation loads.
  text: string | null;
};

// The translation, centred above a clicked word. Its parent, the word, must be `relative`.
// Hidden from screen readers: read out mid-sentence, it would break up the Portuguese.
export function WordGloss({ text }: WordGlossProps) {
  const glossRef = useRef<HTMLSpanElement>(null);
  const [shift, setShift] = useState(0);

  // A gloss longer than its word would stick out at the start or end of a line, so it's moved
  // back inside the paragraph. Before paint, so the reader never sees it move.
  useLayoutEffect(() => {
    const gloss = glossRef.current;
    const word = gloss?.parentElement;
    const paragraph = word?.parentElement;
    if (!gloss || !word || !paragraph) return;

    const wordEdges = word.getBoundingClientRect();
    const paragraphEdges = paragraph.getBoundingClientRect();
    const glossLeft = (wordEdges.left + wordEdges.right - gloss.offsetWidth) / 2;
    const glossRight = glossLeft + gloss.offsetWidth;

    if (glossLeft < paragraphEdges.left) setShift(paragraphEdges.left - glossLeft);
    else if (glossRight > paragraphEdges.right) setShift(paragraphEdges.right - glossRight);
    else setShift(0);
  }, [text]);

  return (
    <>
      {/* Pushes the word's line down 14px to make room for the gloss: an invisible character,
          raised 14px, makes the line taller. This one also stops a line break before the word. */}
      <span aria-hidden="true" className="align-[14px] select-none">
        {'\u2060'}
      </span>
      <span
        ref={glossRef}
        aria-hidden="true"
        style={{ translate: `calc(-50% + ${shift}px)` }}
        className="absolute bottom-full left-1/2 font-body text-base/sm font-semibold whitespace-nowrap text-link select-none max-md:text-sm/sm"
      >
        {text ?? <span className="my-1 block h-3 w-13 rounded-sm bg-line" />}
      </span>
    </>
  );
}
