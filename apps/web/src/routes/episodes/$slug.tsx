import { type PublicEpisodeDetail, youtubeId } from '@ebn/contracts';
import { createFileRoute, Link, useRouter } from '@tanstack/react-router';
import { useRef, useState } from 'react';

import { EpisodeVideo, type EpisodeVideoHandle } from '../../components/episode-video';
import { ExplanationDrawer } from '../../components/explanation-drawer';
import { ExplanationPanel } from '../../components/explanation-panel';
import { SignInDialog } from '../../components/login/sign-in-dialog';
import { PdfDownloadLink } from '../../components/pdf-download-link';
import { TranscriptWords } from '../../components/transcript-words';
import { TranslationMessage } from '../../components/translation-message';
import { WordExplanation } from '../../components/word-explanation';
import { fetchEpisode } from '../../lib/fetch-episode';
import { formatDate, formatMinutes } from '../../lib/format';
import { breadcrumbList, jsonLdTag, newsArticle, pageHead, SITE_URL } from '../../lib/seo';
import { spokenWordIndex } from '../../lib/spoken-word';
import { toStories } from '../../lib/stories';
import { useExplanations } from '../../lib/use-explanations';
import { hasNoTranslation, useGlosses } from '../../lib/use-glosses';
import { youtubeThumbnailPath } from '../../lib/youtube-thumbnail';

export const Route = createFileRoute('/episodes/$slug')({
  loader: ({ params }) => fetchEpisode({ data: params.slug }),
  head: ({ loaderData, params }) => {
    if (!loaderData) return {};

    const path = `/episodes/${params.slug}`;
    const videoId = loaderData.youtubeUrl ? youtubeId(loaderData.youtubeUrl) : null;
    // Absolute, on the live domain: link previews and Google fetch it from outside. JPEG, since
    // some link previews don't show WebP.
    const image = videoId ? `${SITE_URL}${youtubeThumbnailPath(videoId, 'jpg')}` : null;

    const head = pageHead({
      title: `${loaderData.title} | Easy Brazilian News`,
      path,
      shareTitle: loaderData.title,
      description: loaderData.metaDescription,
      type: 'article',
      image,
    });

    const article = newsArticle({
      headline: loaderData.title,
      path,
      date: loaderData.date,
      description: loaderData.metaDescription,
      image,
    });
    head.meta.push(jsonLdTag(article));

    // The same two steps as the breadcrumb at the top of the page.
    const breadcrumbs = breadcrumbList([
      { name: 'Home', path: '/' },
      { name: formatDate(loaderData.date), path },
    ]);
    head.meta.push(jsonLdTag(breadcrumbs));

    return head;
  },
  component: EpisodeRoute,
});

function EpisodeRoute() {
  const episode = Route.useLoaderData();
  return <EpisodePage episode={episode} />;
}

export function EpisodePage({ episode }: { episode: PublicEpisodeDetail }) {
  const words = episode.words ?? [];
  const stories = toStories(words);
  // Holds the word, not the time: the time changes 20 times a second, but React skips the
  // re-render when the new index is the same as the old one.
  const [spokenIndex, setSpokenIndex] = useState<number | null>(null);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const selectedWord = selectedIndex === null ? undefined : words[selectedIndex];
  const { glosses, showGloss, hideGloss } = useGlosses(episode.slug);
  const { explanations, loadExplanation } = useExplanations(episode.slug);
  const videoRef = useRef<EpisodeVideoHandle>(null);

  const drawerRef = useRef<HTMLDialogElement>(null);
  const signInDialogRef = useRef<HTMLDialogElement>(null);
  const router = useRouter();

  function clickWord(index: number) {
    const gloss = glosses.get(index);
    // A second click removes the translation, or the message, and leaves the panel as it is.
    // Only the selected word shows a message.
    if (gloss?.isShown && (!hasNoTranslation(gloss) || index === selectedIndex)) {
      hideGloss(index);
      return;
    }

    setSelectedIndex(index);
    // Neither is awaited, so they load at the same time and one can fail without the other.
    void showGloss(index);
    void loadExplanation(index);
    // Not showModal(): that blocks the transcript, so tapping another word would do nothing.
    drawerRef.current?.show();
  }

  function closeDrawer() {
    drawerRef.current?.close();
  }

  function playFromSelectedWord() {
    closeDrawer();
    if (selectedWord) videoRef.current?.seekTo(selectedWord.start);
  }

  const selectedGloss = selectedIndex === null ? undefined : glosses.get(selectedIndex);
  const selectedExplanation = selectedIndex === null ? undefined : explanations.get(selectedIndex);

  async function loadWordAfterSignIn() {
    signInDialogRef.current?.close();
    // Runs the root's beforeLoad again, so the header and the messages see the new session.
    await router.invalidate();
    if (selectedIndex === null) return;

    void loadExplanation(selectedIndex);
    if (selectedGloss && hasNoTranslation(selectedGloss)) void showGloss(selectedIndex);
  }

  const glossStatus = selectedGloss?.status;
  const translationMessage = selectedIndex !== null &&
    selectedGloss?.isShown &&
    (glossStatus === 'failed' || glossStatus === 'limitReached') && (
      <TranslationMessage
        status={glossStatus}
        onTryAgain={() => void showGloss(selectedIndex)}
        onLogIn={() => signInDialogRef.current?.showModal()}
        onHide={() => hideGloss(selectedIndex)}
      />
    );
  const wordExplanation = selectedIndex !== null && selectedExplanation && (
    <WordExplanation
      explanation={selectedExplanation}
      onTryAgain={() => void loadExplanation(selectedIndex)}
      onLogIn={() => signInDialogRef.current?.showModal()}
    />
  );

  return (
    <main className="max-lg:bg-page">
      <nav aria-label="Breadcrumb" className="page-width pt-lg text-sm/sm">
        <ol className="flex items-center gap-sm">
          <li>
            <Link to="/" className="font-medium text-link underline">
              Home
            </Link>
          </li>
          <li aria-hidden className="text-muted">
            ›
          </li>
          <li aria-current="page" className="text-muted">
            {formatDate(episode.date)}
          </li>
        </ol>
      </nav>

      {/* The side column spans both rows, and extra height goes to the transcript's row, so a long
          summary never leaves a gap under the video. */}
      <div className="page-width grid gap-md pt-lg pb-2xl lg:gap-2xl lg:pb-18 lg:grid-cols-[minmax(0,744px)_328px] lg:grid-rows-[auto_1fr] lg:items-start">
        <div className="flex flex-col gap-lg">
          <div className="flex flex-col gap-3">
            <h1 className="font-heading text-2xl/2xl font-semibold tracking-tight md:text-3xl/3xl">
              {episode.title}
            </h1>
            <p className="text-sm/sm text-muted">
              {formatDate(episode.date)}
              {episode.audioDurationSecs !== null &&
                ` · ${formatMinutes(episode.audioDurationSecs)}`}
              {' · Read by an AI voice'}
            </p>
          </div>
          <EpisodeVideo
            ref={videoRef}
            episode={episode}
            onTimeUpdate={(seconds) => setSpokenIndex(spokenWordIndex(words, seconds))}
          />
        </div>

        {/* Full height, because the panel can only stick inside its parent. `contents` below lg:
            the summary is then a plain grid item, as if this <div> weren't there. */}
        <div className="contents lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:flex lg:flex-col lg:gap-md lg:self-stretch">
          {(episode.summary || episode.storyTitles.length > 0) && (
            <aside className="flex flex-col gap-3 rounded-md border border-t-[3px] border-card-line border-t-link bg-card px-md py-5 lg:border-line lg:border-t-link lg:bg-transparent lg:p-lg">
              <h2 className="text-[13px]/[16px] font-semibold tracking-caps text-link uppercase">
                Summary
              </h2>
              {episode.summary && (
                <div
                  className="text-base/base max-lg:text-lg/xl [&_a]:text-link [&_a]:underline [&>*+*]:mt-3 [&_strong]:font-semibold [&_ul]:list-disc [&_ul]:pl-lg"
                  // Safe as HTML: the API cleans it before saving.
                  dangerouslySetInnerHTML={{ __html: episode.summary }}
                />
              )}
              {episode.storyTitles.length > 0 && (
                <ol className="flex flex-col gap-sm pt-xs max-lg:text-lg/xl">
                  {episode.storyTitles.map((storyTitle, index) => (
                    <li key={storyTitle}>
                      <a href={`#story-${index + 1}`} className="font-medium text-link underline">
                        {index + 1}. {storyTitle}
                      </a>
                    </li>
                  ))}
                </ol>
              )}
            </aside>
          )}
          {stories.length > 0 && (
            <ExplanationPanel
              selectedWord={selectedWord?.text ?? null}
              explanation={wordExplanation}
              onPlayFromHere={playFromSelectedWord}
            />
          )}
        </div>

        {stories.length > 0 && (
          <section className="flex flex-col gap-md max-lg:pt-xl lg:col-start-1 lg:gap-10">
            <div className="flex flex-col gap-3">
              {/* Wraps on phones narrower than 360px, where the button doesn't fit beside the heading. */}
              <div className="flex flex-wrap items-start justify-between gap-x-xs gap-y-3 md:items-center">
                {/* On phones, as tall as the button, so a message under the button doesn't move it. */}
                <h2 className="font-heading text-2xl/2xl font-semibold max-md:leading-11">
                  Transcript
                </h2>
                <PdfDownloadLink slug={episode.slug} theme="light" />
                <PdfDownloadLink slug={episode.slug} theme="dark" />
              </div>
              {/* Desktop has this hint in ExplanationPanel. */}
              <p className="text-[18px]/[26px] lg:hidden">Tap a word to see what it means here.</p>
            </div>
            {stories.map((story, index) => (
              <div
                key={index}
                className="flex flex-col gap-3 max-lg:rounded-md max-lg:border max-lg:border-card-line max-lg:bg-card max-lg:px-md max-lg:py-5"
              >
                {story.titleWords.length > 0 && (
                  <h3
                    id={story.anchor ?? undefined}
                    className="scroll-mt-lg font-heading text-xl/xl font-semibold"
                    lang="pt-BR"
                  >
                    <TranscriptWords
                      words={story.titleWords}
                      spokenIndex={spokenIndex}
                      glosses={glosses}
                      selectedIndex={selectedIndex}
                      translationMessage={translationMessage}
                      onClickWord={clickWord}
                    />
                  </h3>
                )}
                <p className="text-lg/transcript" lang="pt-BR">
                  <TranscriptWords
                    words={story.bodyWords}
                    spokenIndex={spokenIndex}
                    glosses={glosses}
                    selectedIndex={selectedIndex}
                    translationMessage={translationMessage}
                    onClickWord={clickWord}
                  />
                </p>
              </div>
            ))}
          </section>
        )}
      </div>

      <ExplanationDrawer
        ref={drawerRef}
        selectedWord={selectedWord?.text ?? null}
        explanation={wordExplanation}
        onPlayFromHere={playFromSelectedWord}
        onClose={closeDrawer}
      />

      <SignInDialog
        ref={signInDialogRef}
        heading="Log in for more"
        onSignedIn={loadWordAfterSignIn}
        onClose={() => signInDialogRef.current?.close()}
      />
    </main>
  );
}
