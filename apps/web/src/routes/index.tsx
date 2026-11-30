import type { PublicEpisode, PublicEpisodePage } from '@ebn/contracts';
import { createFileRoute, Link } from '@tanstack/react-router';
import { createServerFn } from '@tanstack/react-start';

import { EpisodeCover } from '../components/episode-cover';
import { fetchFromApi } from '../lib/api';
import { formatDate, formatMinutes } from '../lib/format';
import { canonicalLink } from '../lib/seo';

// Always runs on the server, so the API's address never reaches the browser.
const fetchEpisodes = createServerFn({ method: 'GET' }).handler(async () => {
  const res = await fetchFromApi('/api/episodes');
  if (!res.ok) throw new Error(`Episodes request failed with ${res.status}`);

  // Page 1 is newest first, and Home only needs the first 7.
  const firstPage: PublicEpisodePage = await res.json();
  return firstPage.episodes;
});

export const Route = createFileRoute('/')({
  loader: () => fetchEpisodes(),
  head: () => ({
    // 53 characters; Google cuts titles at about 60.
    meta: [{ title: 'Easy Brazilian News: slow Portuguese news from Brazil' }],
    links: [canonicalLink('/')],
  }),
  component: HomeRoute,
});

function HomeRoute() {
  const episodes = Route.useLoaderData();
  return <HomePage episodes={episodes} />;
}

export function HomePage({ episodes }: { episodes: PublicEpisode[] }) {
  const [latest, ...rest] = episodes;
  const earlier = rest.slice(0, 6);

  return (
    <main>
      <section className="page-width flex flex-col gap-3 pt-xl pb-xl md:pt-14">
        <h1 className="font-heading text-2xl/2xl font-semibold tracking-tight md:text-3xl/3xl">
          Brazilian news in slow, clear Portuguese
        </h1>
        <p className="text-lg/[28px] text-muted max-md:text-base">
          Short news stories from Brazil, with a transcript you can click for translations.
        </p>
      </section>

      {latest && (
        <section className="page-width flex flex-col gap-lg pb-18 lg:flex-row lg:items-center lg:gap-2xl">
          {/* Hidden from screen readers: the button below goes to the same page. */}
          <Link
            to="/episodes/$slug"
            params={{ slug: latest.slug }}
            aria-hidden
            tabIndex={-1}
            className="lg:w-[672px] lg:shrink-0"
          >
            <EpisodeCover episode={latest} size="large" />
          </Link>
          <div className="flex flex-col gap-md">
            <p className="text-[13px]/[16px] font-semibold tracking-caps text-link uppercase">
              Latest episode
            </p>
            <h2 className="font-heading text-2xl/2xl font-semibold">{latest.title}</h2>
            <p className="text-sm/sm text-muted">
              {formatDate(latest.date)}
              {latest.audioDurationSecs !== null && ` · ${formatMinutes(latest.audioDurationSecs)}`}
              {' · AI voice'}
            </p>
            {latest.storyTitles.length > 0 && (
              <div className="flex flex-col gap-sm py-xs">
                <h3 className="text-[15px]/[20px] font-semibold">In this episode</h3>
                <ul className="flex list-inside list-disc flex-col gap-sm text-base/base">
                  {latest.storyTitles.map((storyTitle) => (
                    <li key={storyTitle}>{storyTitle}</li>
                  ))}
                </ul>
              </div>
            )}
            <Link
              to="/episodes/$slug"
              params={{ slug: latest.slug }}
              className="self-start rounded-md bg-text px-5 py-3 text-[15px]/[18px] font-semibold text-bg"
            >
              Read the transcript
            </Link>
          </div>
        </section>
      )}

      {earlier.length > 0 && (
        <section className="border-t border-line">
          <div className="page-width flex flex-col gap-xl pt-14 pb-18">
            <h2 className="font-heading text-2xl/2xl font-semibold">Earlier episodes</h2>
            <ul className="grid gap-x-xl gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
              {earlier.map((episode, index) => (
                // Phones show 4: six full-width covers made the page too long.
                <li key={episode.slug} className={index >= 4 ? 'max-sm:hidden' : undefined}>
                  {/* One link per card, so a screen reader hears the title once. */}
                  <Link
                    to="/episodes/$slug"
                    params={{ slug: episode.slug }}
                    className="group flex flex-col gap-3"
                  >
                    <EpisodeCover episode={episode} size="small" />
                    <p className="text-sm/sm text-muted">{formatDate(episode.date)}</p>
                    <h3 className="font-heading text-lg/base font-semibold group-hover:underline">
                      {episode.title}
                    </h3>
                  </Link>
                </li>
              ))}
            </ul>
            <Link
              to="/episodes"
              className="self-start rounded-md border border-text px-5 py-3 text-[15px]/[18px] font-semibold"
            >
              Older episodes
            </Link>
          </div>
        </section>
      )}
    </main>
  );
}
