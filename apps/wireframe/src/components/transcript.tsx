import { memo, useLayoutEffect, useRef } from 'react';

import type { Story, Word } from '../data/episodes';
import type { LoadStatus } from '../hooks/use-explanation';
import { usePhraseSelection } from '../hooks/use-phrase-selection';
import { classNames } from '../lib/format';
import type { WordRange } from '../lib/selection';

type TranscriptProps = {
  stories: readonly Story[];
  words: readonly Word[];
  activeIndex: number;
  hasStarted: boolean;
  selection: WordRange | null;
  glossStatus: LoadStatus | null;
  glossText: string;
  onSelect: (range: WordRange) => void;
};

function isInRange(index: number, range: WordRange | null): boolean {
  return range !== null && index >= range.start && index <= range.end;
}

// Memoised: the episode page re-renders on every frame of the video, but the transcript only
// needs to when the spoken word or the selection changes. Every prop is a primitive or a
// stable reference for that reason.
export const Transcript = memo(function Transcript({
  stories,
  words,
  activeIndex,
  hasStarted,
  selection,
  glossStatus,
  glossText,
  onSelect,
}: TranscriptProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  usePhraseSelection(containerRef, words, selection, onSelect);

  return (
    // translate="no": the browser's offer to translate the page would replace the Portuguese.
    <div ref={containerRef} translate="no" className="flex flex-col gap-8 lg:gap-10">
      {stories.map((story) => (
        <section key={story.id} aria-labelledby={story.id} className="flex flex-col gap-3">
          {/* Below desktop the player bar covers the top of the screen, so leave room for it. */}
          <h3
            id={story.id}
            className="scroll-mt-6 text-lg/5.5 font-semibold max-lg:scroll-mt-20 md:text-xl/6"
          >
            {story.title}
          </h3>
          <p className="text-lg/7 md:text-xl/7.5 lg:text-xl/8">
            {story.words.map((word) => (
              <TranscriptWord
                key={word.index}
                word={word}
                readState={readStateOf(word.index, activeIndex, hasStarted)}
                isSelected={isInRange(word.index, selection)}
                // The space is highlighted only inside a phrase.
                isSpaceSelected={
                  isInRange(word.index, selection) && isInRange(word.index + 1, selection)
                }
                gloss={selection?.start === word.index ? { glossStatus, glossText } : null}
              />
            ))}
          </p>
        </section>
      ))}
    </div>
  );
});

type ReadState = 'not-started' | 'read' | 'spoken' | 'unread';

function readStateOf(index: number, activeIndex: number, hasStarted: boolean): ReadState {
  if (!hasStarted) return 'not-started';
  if (index === activeIndex) return 'spoken';
  return index < activeIndex ? 'read' : 'unread';
}

const readStateClass: Record<ReadState, string> = {
  'not-started': 'text-ink',
  read: 'text-ink',
  // A text stroke instead of bold, so the word doesn't get wider and re-wrap the line.
  spoken: 'text-ink underline underline-offset-4 [-webkit-text-stroke:0.6px_currentColor]',
  unread: 'text-faint',
};

type TranscriptWordProps = {
  word: Word;
  readState: ReadState;
  isSelected: boolean;
  isSpaceSelected: boolean;
  gloss: { glossStatus: LoadStatus | null; glossText: string } | null;
};

function TranscriptWord({
  word,
  readState,
  isSelected,
  isSpaceSelected,
  gloss,
}: TranscriptWordProps) {
  const showsGloss = gloss !== null && gloss.glossStatus !== 'blocked';

  return (
    <>
      <span
        data-word-index={word.index}
        className={classNames(
          'cursor-pointer rounded-sm',
          readStateClass[readState],
          isSelected && 'bg-box',
          // Room above the word for its gloss. Padding outside the background keeps the grey
          // box on the word only.
          showsGloss && 'relative inline-block bg-clip-content pt-5',
        )}
      >
        {/* The gloss goes before the text, so a selection starting at the word leaves it
            out. The text node itself is never replaced, so a mouse selection survives the
            gloss appearing. */}
        {showsGloss && <Gloss isLoading={gloss.glossStatus === 'loading'} text={gloss.glossText} />}
        {word.text}
      </span>
      <span className={isSpaceSelected ? 'bg-box' : undefined}> </span>
    </>
  );
}

type GlossProps = { isLoading: boolean; text: string };

function Gloss({ isLoading, text }: GlossProps) {
  const glossRef = useRef<HTMLSpanElement>(null);

  // Starts at the word's left edge. Near the end of a line that can stick out past the
  // screen and scroll the whole page sideways, so line it up with the word's right edge.
  useLayoutEffect(() => {
    const gloss = glossRef.current;
    const paragraph = gloss?.closest('p');
    if (!gloss || !paragraph) return;

    gloss.style.left = '0';
    gloss.style.right = 'auto';
    if (gloss.getBoundingClientRect().right > paragraph.getBoundingClientRect().right) {
      gloss.style.left = 'auto';
      gloss.style.right = '0';
    }
  }, [isLoading, text]);

  return (
    <span
      ref={glossRef}
      aria-hidden="true"
      className="absolute top-0 text-sm/4.5 font-medium whitespace-nowrap text-muted select-none"
    >
      {isLoading ? (
        <span className="mt-1 block h-3 w-14 animate-pulse rounded-sm bg-line-soft" />
      ) : (
        text
      )}
    </span>
  );
}
