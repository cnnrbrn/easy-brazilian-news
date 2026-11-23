import type { PublicEpisode } from '@ebn/contracts';
import { createFileRoute } from '@tanstack/react-router';
import { createServerFn } from '@tanstack/react-start';

import { EpisodeCover } from '../components/episode-cover';

// Always runs on the server, so the API's address never reaches the browser.
const fetchEpisodes = createServerFn({ method: 'GET' }).handler(async () => {
  const apiUrl = process.env.API_URL ?? 'http://localhost:3000';
  const res = await fetch(`${apiUrl}/api/episodes`);
  if (!res.ok) throw new Error(`Episodes request failed with ${res.status}`);

  const episodes: PublicEpisode[] = await res.json();
  return episodes;
});

export const Route = createFileRoute('/')({
  loader: () => fetchEpisodes(),
  component: HomeRoute,
});

function HomeRoute() {
  const episodes = Route.useLoaderData();
  return <HomePage episodes={episodes} />;
}

// '2026-09-15' parses as midnight UTC. Without UTC here, a browser in Brazil would show the 14th.
const dateFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'UTC' });

function formatDate(date: string) {
  return dateFormat.format(new Date(date));
}

// Before the audio exists there are no title words, so the cover falls back to the episode title.
function coverTitle(episode: PublicEpisode) {
  return episode.storyTitles[0] ?? episode.title;
}

export function HomePage({ episodes }: { episodes: PublicEpisode[] }) {
  const [latest, ...rest] = episodes;
  const earlier = rest.slice(0, 6);

  // The list is newest first, so the oldest episode is position 0.
  function positionOf(index: number) {
    return episodes.length - 1 - index;
  }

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
          <div className="lg:w-[672px] lg:shrink-0">
            <EpisodeCover
              title={coverTitle(latest)}
              date={latest.date}
              position={positionOf(0)}
              size="large"
            />
          </div>
          <div className="flex flex-col gap-md">
            <p className="text-[13px]/[16px] font-semibold tracking-caps text-link uppercase">
              Latest episode
            </p>
            <h2 className="font-heading text-2xl/2xl font-semibold">{latest.title}</h2>
            <p className="text-sm/sm text-muted">
              {formatDate(latest.date)}
              {latest.audioDurationSecs !== null &&
                ` · ${Math.round(latest.audioDurationSecs / 60)} min`}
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
                <li
                  key={episode.slug}
                  className={`flex flex-col gap-3 ${index >= 4 ? 'max-sm:hidden' : ''}`}
                >
                  <EpisodeCover
                    title={coverTitle(episode)}
                    date={episode.date}
                    position={positionOf(index + 1)}
                    size="small"
                  />
                  <p className="text-sm/sm text-muted">{formatDate(episode.date)}</p>
                  <h3 className="font-heading text-lg/base font-semibold">{episode.title}</h3>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </main>
  );
}
