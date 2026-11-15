import { EpisodeCard } from '../components/episode-card';
import { container } from '../components/styles';
import { episodes, type Episode } from '../data/episodes';
import { formatMonth } from '../lib/format';
import { Link, useLocation } from '../router';
import { NotFoundPage } from './simple-pages';

const PAGE_SIZE = 12;

// Page links, not infinite scroll, so Google can reach every episode and the footer stays
// reachable.
function pageFromParam(param: string | null): number | null {
  if (param === null) return 1;
  const page = Number(param);
  return Number.isInteger(page) && page >= 1 ? page : null;
}

function pageHref(page: number): string {
  return page === 1 ? '/episodes' : `/episodes?page=${page}`;
}

type MonthGroup = { month: string; episodes: Episode[] };

function groupByMonth(pageEpisodes: Episode[]): MonthGroup[] {
  const groups: MonthGroup[] = [];
  for (const episode of pageEpisodes) {
    const month = formatMonth(episode.date);
    const lastGroup = groups.at(-1);
    if (lastGroup?.month === month) {
      lastGroup.episodes.push(episode);
    } else {
      groups.push({ month, episodes: [episode] });
    }
  }
  return groups;
}

export function EpisodesPage() {
  const { searchParams } = useLocation();
  const pageCount = Math.ceil(episodes.length / PAGE_SIZE);
  const page = pageFromParam(searchParams.get('page'));

  if (page === null || page > pageCount) return <NotFoundPage />;

  const pageEpisodes = episodes.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const pagerLink = 'rounded-md border border-line px-3.5 py-2.75 text-[15px]/4.5 font-medium';

  return (
    <main className={`${container} flex flex-col gap-8 pt-8 pb-10 lg:pt-12`}>
      <h1 className="text-[28px]/8.5 font-bold">All episodes</h1>

      {groupByMonth(pageEpisodes).map((group) => (
        <section key={group.month} className="flex flex-col gap-5">
          <h2 className="text-[22px]/7 font-bold">{group.month}</h2>
          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            {group.episodes.map((episode) => (
              <EpisodeCard key={episode.slug} episode={episode} />
            ))}
          </div>
        </section>
      ))}

      <nav aria-label="Pages" className="flex items-center justify-between">
        {page > 1 ? (
          <Link to={pageHref(page - 1)} className={pagerLink}>
            Newer
          </Link>
        ) : (
          <span className={`${pagerLink} invisible`}>Newer</span>
        )}
        <span className="text-[15px]/4.5 text-muted">
          Page {page} of {pageCount}
        </span>
        {page < pageCount ? (
          <Link to={pageHref(page + 1)} className={pagerLink}>
            Older
          </Link>
        ) : (
          <span className={`${pagerLink} invisible`}>Older</span>
        )}
      </nav>
    </main>
  );
}
