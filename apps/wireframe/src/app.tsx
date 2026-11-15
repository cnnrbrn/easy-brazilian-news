import { AppDialogs } from './components/app-dialogs';
import { Footer } from './components/footer';
import { Header } from './components/header';
import { Toast } from './components/toast';
import { findEpisode } from './data/episodes';
import { AccountPage } from './pages/account-page';
import { EpisodePage } from './pages/episode-page';
import { EpisodesPage } from './pages/episodes-page';
import { HomePage } from './pages/home-page';
import { LoginPage } from './pages/login-page';
import {
  HowItWorksPage,
  NotFoundPage,
  PlaceholderPage,
  UnsubscribedPage,
} from './pages/simple-pages';
import { useLocation } from './router';

function CurrentPage() {
  const { pathname, searchParams } = useLocation();

  if (pathname === '/') return <HomePage />;
  if (pathname === '/episodes') return <EpisodesPage />;
  if (pathname === '/login') return <LoginPage redirect={searchParams.get('redirect')} />;
  if (pathname === '/account') return <AccountPage />;
  if (pathname === '/unsubscribed') return <UnsubscribedPage />;
  if (pathname === '/how-it-works') return <HowItWorksPage />;
  if (pathname === '/terms') return <PlaceholderPage title="Terms" />;
  if (pathname === '/privacy') return <PlaceholderPage title="Privacy" />;

  const episodeSlug = /^\/episodes\/([^/]+)$/.exec(pathname)?.[1];
  const episode = episodeSlug === undefined ? undefined : findEpisode(episodeSlug);
  // The key gives each episode a fresh player and selection.
  if (episode !== undefined) return <EpisodePage key={episode.slug} episode={episode} />;

  return <NotFoundPage />;
}

export function App() {
  return (
    <div className="flex min-h-svh flex-col">
      <Header />
      <div className="flex grow flex-col">
        <CurrentPage />
      </div>
      <Footer />
      <AppDialogs />
      <Toast />
    </div>
  );
}
