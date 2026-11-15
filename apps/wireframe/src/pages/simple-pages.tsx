import { useEffect } from 'react';

import { EpisodeCard } from '../components/episode-card';
import {
  container,
  primaryButton,
  sectionLabel,
  secondaryButton,
  textLink,
} from '../components/styles';
import { latestEpisode } from '../data/episodes';
import { Link } from '../router';
import { openLogin, setSubscribed, showToast, useAppState } from '../state/store';

const pageClass = `${container} flex max-w-160 grow flex-col gap-5 py-10 lg:py-16`;
const titleClass = 'text-[28px]/8.5 font-bold';
const bodyClass = 'text-[15px]/5 text-muted';

export function NotFoundPage() {
  return (
    <main className={pageClass}>
      <h1 className={titleClass}>Page not found</h1>
      <p className={bodyClass}>We couldn't find that episode. It may have moved.</p>
      <Link to="/episodes" className={primaryButton}>
        See all episodes
      </Link>
      <p className={`${sectionLabel} pt-3`}>LATEST EPISODE</p>
      <EpisodeCard episode={latestEpisode} />
    </main>
  );
}

// Where the one-click unsubscribe link in every email lands.
export function UnsubscribedPage() {
  const isLoggedIn = useAppState((current) => current.userEmail !== null);

  useEffect(() => {
    setSubscribed(false);
  }, []);

  function handleUndo() {
    if (!isLoggedIn) {
      openLogin('email');
      return;
    }
    setSubscribed(true);
    showToast("You're subscribed again.");
  }

  return (
    <main className={pageClass}>
      <h1 className={titleClass}>You're unsubscribed</h1>
      <p className={bodyClass}>
        You won't get new-episode emails. You can turn them back on in your account.
      </p>
      <button type="button" onClick={handleUndo} className={secondaryButton}>
        Undo
      </button>
      <Link to={`/episodes/${latestEpisode.slug}`} className={`text-[15px]/4.5 ${textLink}`}>
        Watch the latest episode
      </Link>
    </main>
  );
}

export function HowItWorksPage() {
  return (
    <main className={pageClass}>
      <h1 className={titleClass}>How it works</h1>
      <ol className="flex list-decimal flex-col gap-3 pl-5 text-[15px]/5">
        <li>Each episode is a few short news stories from Brazil, read slowly by an AI voice.</li>
        <li>
          Watch the video. The word being read is highlighted, in the video and the transcript.
        </li>
        <li>Click a word or select a phrase for its translation and an explanation.</li>
        <li>With a free account, download the transcript as a PDF.</li>
      </ol>
    </main>
  );
}

export function PlaceholderPage({ title }: { title: string }) {
  return (
    <main className={pageClass}>
      <h1 className={titleClass}>{title}</h1>
      <p className={bodyClass}>
        Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut
        labore et dolore magna aliqua.
      </p>
    </main>
  );
}
