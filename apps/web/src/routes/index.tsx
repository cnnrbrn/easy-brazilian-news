import type { PublicEpisode } from '@ebn/contracts';
import { createFileRoute } from '@tanstack/react-router';
import { createServerFn } from '@tanstack/react-start';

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

// UTC, because the date has no time: in local time, Brazil's evening would show the day before.
const dateFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'UTC' });

export function HomePage({ episodes }: { episodes: PublicEpisode[] }) {
  return (
    <main>
      <h1>Easy Brazilian News</h1>
      <ul>
        {episodes.map((episode) => (
          <li key={episode.slug}>
            <h2>{episode.title}</h2>
            <time dateTime={episode.date}>{dateFormat.format(new Date(episode.date))}</time>
          </li>
        ))}
      </ul>
    </main>
  );
}
