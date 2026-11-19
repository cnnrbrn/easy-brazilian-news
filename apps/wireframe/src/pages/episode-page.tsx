import { useEffect, useRef, useState } from 'react';

import { EmailBlock } from '../components/email-block';
import { ExplanationPanel } from '../components/explanation-panel';
import { PdfLink } from '../components/pdf-link';
import { PlayerBar } from '../components/player-bar';
import { container, sectionLabel, textLink } from '../components/styles';
import { Transcript } from '../components/transcript';
import { VideoBox } from '../components/video-box';
import type { Episode } from '../data/episodes';
import { useExplanation } from '../hooks/use-explanation';
import { useFakePlayer } from '../hooks/use-fake-player';
import { classNames, formatDate, minutesLabel } from '../lib/format';
import { wordIndexAt } from '../lib/word-timing';
import { Link } from '../router';

const DESKTOP_QUERY = '(min-width: 1024px)';
const SHEET_ID = 'explanation-sheet';

// On phone and tablet the sheet covers the bottom of the screen. Scroll so the chosen word
// stays visible above it.
function scrollWordAboveSheet(wordIndex: number) {
  if (window.matchMedia(DESKTOP_QUERY).matches) return;

  const word = document.querySelector(`[data-word-index="${wordIndex}"]`);
  const sheet = document.getElementById(SHEET_ID);
  if (word === null || sheet === null) return;

  const wordBottom = word.getBoundingClientRect().bottom;
  const sheetTop = sheet.getBoundingClientRect().top;
  if (wordBottom > sheetTop - 16) {
    window.scrollBy({ top: wordBottom - sheetTop + 48, behavior: 'smooth' });
  }
}

// The title of the story being read, shown under the desktop player bar.
function storyTitleAt(episode: Episode, wordIndex: number): string {
  const storyId = episode.words[wordIndex]?.storyId;
  const story = episode.stories.find((candidate) => candidate.id === storyId);
  return story?.title ?? '';
}

// Plain anchors: the browser scrolls to the heading and respects its scroll margin.
function StoryLinks({ episode }: { episode: Episode }) {
  return (
    <ol className="flex flex-col gap-2 pt-1">
      {episode.stories.map((story, number) => (
        <li key={story.id}>
          <a href={`#${story.id}`} className={`text-base/5 font-medium ${textLink}`}>
            {number + 1}. {story.title}
          </a>
        </li>
      ))}
    </ol>
  );
}

export function EpisodePage({ episode }: { episode: Episode }) {
  const player = useFakePlayer(episode.durationMs);
  const activeIndex = player.hasStarted ? wordIndexAt(episode.words, player.currentMs) : -1;
  const { explanation, select, close } = useExplanation(
    episode.words,
    episode.sentenceTranslations,
  );
  const selection = explanation?.range ?? null;

  useEffect(() => {
    if (selection !== null) scrollWordAboveSheet(selection.start);
  }, [selection]);

  // The player bar shows only once the video is off screen.
  const bigVideoRef = useRef<HTMLDivElement>(null);
  const [isBigVideoVisible, setIsBigVideoVisible] = useState(true);

  useEffect(() => {
    const bigVideo = bigVideoRef.current;
    if (bigVideo === null) return;

    const observer = new IntersectionObserver(([entry]) => {
      if (entry !== undefined) setIsBigVideoVisible(entry.isIntersecting);
    });
    observer.observe(bigVideo);
    return () => observer.disconnect();
  }, []);

  function playFromSelection() {
    if (selection === null) return;
    const firstWord = episode.words[selection.start];
    if (firstWord !== undefined) player.playFrom(firstWord.startMs);
  }

  function showVideo() {
    bigVideoRef.current?.scrollIntoView({ block: 'center' });
  }

  const isVideoScrolledAway = player.hasStarted && !isBigVideoVisible;

  return (
    <>
      <main>
        <div className={container}>
          <nav className="flex items-center gap-2 pt-4 text-sm/4.5 lg:pt-6">
            <Link to="/" className={`font-medium ${textLink}`}>
              Home
            </Link>
            <span className="text-muted">›</span>
            <span className="text-muted">{formatDate(episode.date)}</span>
          </nav>
        </div>

        {/* Desktop: a right column from the title down, like the Real Spanish Stories story page. */}
        <div className="mx-auto max-w-300 md:px-10 lg:grid lg:grid-cols-[minmax(0,1fr)_20.5rem] lg:gap-12">
          <div className={classNames('min-w-0', explanation !== null && 'max-lg:pb-[55vh]')}>
            <div className="flex flex-col gap-2.5 px-5 pt-4 pb-5 md:px-0 lg:gap-3 lg:pt-6 lg:pb-6">
              <h1 className="text-[24px]/[1.2] font-bold md:text-[30px]/[1.2] lg:text-[36px]/[1.2]">
                {episode.title}
              </h1>
              <p className="text-sm/4.5 text-muted md:text-[15px]/4.5">
                {formatDate(episode.date)} · {minutesLabel(episode.durationMs)} · Read by an AI
                voice
              </p>
            </div>

            <div ref={bigVideoRef}>
              <VideoBox
                player={player}
                words={episode.words}
                activeIndex={activeIndex}
                className="md:rounded-lg"
              />
            </div>

            <section className="flex flex-col gap-3 px-5 pt-8 pb-10 md:px-0 lg:hidden">
              <h2 className="text-[22px]/7 font-bold">Summary</h2>
              <p className="text-base/5">{episode.summary}</p>
              <StoryLinks episode={episode} />
            </section>

            <section className="flex flex-col gap-8 border-t border-line px-5 pt-10 pb-14 md:px-0 lg:mt-14 lg:gap-10 lg:pt-14 lg:pb-18">
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-4">
                  <h2 className="text-[22px]/7 font-bold lg:text-2xl/7.5">Transcript</h2>
                  <div className="max-md:hidden">
                    <PdfLink variant="beside-heading" />
                  </div>
                </div>
                <p className="text-[15px]/4.5 text-muted lg:hidden">
                  Tap a word, or the first and last word of a phrase.
                </p>
                <p className="text-[15px]/4.5 text-muted max-lg:hidden">
                  Select a word or phrase to see its translation and an explanation.
                </p>
                {!episode.hasOwnTranscript && (
                  <p className="text-[13px]/4 text-faint">
                    Prototype: every episode shows the same transcript.
                  </p>
                )}
                {/* Phone: a full-width button below the text, so it doesn't crowd the heading. */}
                <div className="pt-2 md:hidden">
                  <PdfLink variant="full-width" />
                </div>
              </div>
              <Transcript
                stories={episode.stories}
                words={episode.words}
                activeIndex={activeIndex}
                hasStarted={player.hasStarted}
                selection={selection}
                glossStatus={explanation?.glossStatus ?? null}
                glossText={explanation?.translation.gloss ?? ''}
                onSelect={select}
              />
            </section>
          </div>

          {/* The player bar takes the summary's place once the video scrolls away, so the
              explanation panel moves up. */}
          <aside className="hidden pt-6 lg:block">
            <div className="sticky top-6 flex flex-col gap-4">
              {isVideoScrolledAway ? (
                <div className="flex flex-col gap-2.5">
                  <PlayerBar
                    player={player}
                    onShowVideo={showVideo}
                    className="rounded-lg border border-line"
                  />
                  <p className="text-sm/4.5 text-muted">{storyTitleAt(episode, activeIndex)}</p>
                </div>
              ) : (
                <section className="flex flex-col gap-3 rounded-lg border border-line p-6">
                  <h2 className={sectionLabel}>SUMMARY</h2>
                  <p className="text-base/5.5">{episode.summary}</p>
                  <StoryLinks episode={episode} />
                </section>
              )}
              <div className="rounded-lg border border-line p-6">
                {explanation === null ? (
                  <div className="flex flex-col gap-3">
                    <p className={sectionLabel}>EXPLANATION</p>
                    <p className="text-[15px]/5 text-muted">
                      Click a word, or select a phrase, to see what it means here.
                    </p>
                  </div>
                ) : (
                  <ExplanationPanel explanation={explanation} onPlayFromHere={playFromSelection} />
                )}
              </div>
            </div>
          </aside>
        </div>
      </main>

      <EmailBlock />

      {/* Phone and tablet: the video isn't pinned, since the transcript already shows the
          spoken word. The bar keeps the controls in reach. */}
      {isVideoScrolledAway && (
        <PlayerBar
          player={player}
          onShowVideo={showVideo}
          className="fixed inset-x-0 top-0 z-10 border-b border-line md:px-7 lg:hidden"
        />
      )}

      {/* Phone and tablet: a bottom sheet, not a modal, so the transcript can still be tapped. */}
      {explanation !== null && (
        <section
          id={SHEET_ID}
          aria-label="Explanation"
          className="fixed inset-x-0 bottom-0 z-20 max-h-[50vh] overflow-y-auto rounded-t-2xl bg-white px-5 pt-3 pb-8 shadow-[0_-4px_24px_#00000026] md:px-10 lg:hidden"
        >
          <div className="mb-3 flex justify-center">
            <div className="h-1 w-10 rounded-xs bg-line" />
          </div>
          <ExplanationPanel
            explanation={explanation}
            onPlayFromHere={playFromSelection}
            onClose={close}
          />
        </section>
      )}
    </>
  );
}
