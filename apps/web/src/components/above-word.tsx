import { type ReactNode, useLayoutEffect, useRef, useState } from 'react';

type AboveWordProps = {
  children: ReactNode;
  // A bubble is taller than a translation, and goes over the translations beside it.
  isBubble?: boolean;
};

// Centres a translation or message above a clicked word. Its parent, the word, must be `relative`.
export function AboveWord({ children, isBubble = false }: AboveWordProps) {
  const contentRef = useRef<HTMLSpanElement>(null);
  const [shift, setShift] = useState(0);

  // Text longer than its word would stick out at the start or end of a line, so it's moved
  // back inside the paragraph. Before paint, so the reader never sees it move.
  useLayoutEffect(() => {
    const content = contentRef.current;
    const word = content?.parentElement;
    const paragraph = word?.parentElement;
    if (!content || !word || !paragraph) return;

    const wordEdges = word.getBoundingClientRect();
    const paragraphEdges = paragraph.getBoundingClientRect();
    const contentLeft = (wordEdges.left + wordEdges.right - content.offsetWidth) / 2;
    const contentRight = contentLeft + content.offsetWidth;

    if (contentLeft < paragraphEdges.left) setShift(paragraphEdges.left - contentLeft);
    else if (contentRight > paragraphEdges.right) setShift(paragraphEdges.right - contentRight);
    else setShift(0);
  }, [children]);

  return (
    <>
      {/* Pushes the word's line down to make room, 14px or 28px: an invisible character, raised that
          much, makes the line taller. This one also stops a line break before the word. */}
      <span
        aria-hidden="true"
        className={`select-none ${isBubble ? 'align-[28px]' : 'align-[14px]'}`}
      >
        {'\u2060'}
      </span>
      <span
        ref={contentRef}
        style={{ translate: `calc(-50% + ${shift}px)` }}
        className={`absolute bottom-full left-1/2 font-body text-base/sm font-semibold whitespace-nowrap select-none max-md:text-sm/sm ${isBubble ? 'z-1' : ''}`}
      >
        {children}
        {/* The arrow: a square turned 45 degrees, over the bubble's bottom edge. It stays above the
            word when the bubble is moved sideways, but never closer than 12px to a corner. */}
        {isBubble && (
          <span
            aria-hidden="true"
            style={{ left: `clamp(12px, calc(50% - ${shift}px), calc(100% - 12px))` }}
            className="absolute -bottom-px size-2.5 -translate-x-1/2 rotate-45 border-r border-b border-line bg-bg dark:border-field"
          />
        )}
      </span>
    </>
  );
}
