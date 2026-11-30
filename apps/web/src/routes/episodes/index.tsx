import { publicEpisodesQuerySchema, type PublicEpisodePage } from '@ebn/contracts';
import { createFileRoute, Link, notFound } from '@tanstack/react-router';
import { createServerFn } from '@tanstack/react-start';

import { coverColour, tagDate } from '../../components/episode-cover';
import { fetchFromApi } from '../../lib/api';
import { groupByMonth } from '../../lib/group-by-month';
import { pageNumbers } from '../../lib/page-numbers';
import { canonicalLink } from '../../lib/seo';

const fetchEpisodePage = createServerFn({ method: 'GET' })
  .validator((page: number) => page)
  .handler(async ({ data: page }) => {
    const res = await fetchFromApi(`/api/episodes?page=${page}`);
    if (!res.ok) throw new Error(`Episodes request failed with ${res.status}`);

    const episodePage: PublicEpisodePage = await res.json();
    return episodePage;
  });

export const Route = createFileRoute('/episodes/')({
  // Same schema as the API. Page 1 and a bad ?page= both become no page, so links to the
  // first page can leave it out, and a bad value shows page 1 instead of an error.
  validateSearch: (search): { page?: number } => {
    const parsed = publicEpisodesQuerySchema.safeParse(search);
    return parsed.success && parsed.data.page > 1 ? { page: parsed.data.page } : {};
  },
  loaderDeps: ({ search }) => ({ page: search.page ?? 1 }),
  loader: async ({ deps }) => {
    const episodePage = await fetchEpisodePage({ data: deps.page });
    // Past the last page there's nothing to show.
    if (episodePage.page > episodePage.pageCount) throw notFound();
    return episodePage;
  },
  head: ({ loaderData }) => {
    const page = loaderData?.page ?? 1;
    // Each page names itself: pointing page 2 at page 1 would hide its episodes from Google.
    const path = page > 1 ? `/episodes?page=${page}` : '/episodes';

    return {
      meta: [{ title: 'All episodes | Easy Brazilian News' }],
      links: [canonicalLink(path)],
    };
  },
  component: AllEpisodesRoute,
});

function AllEpisodesRoute() {
  const episodePage = Route.useLoaderData();
  return <AllEpisodesPage episodePage={episodePage} />;
}

const dayAndMonth = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
});

export function AllEpisodesPage({ episodePage }: { episodePage: PublicEpisodePage }) {
  const { episodes, page, pageCount } = episodePage;

  return (
    <main className="page-width flex flex-col gap-10 pt-xl pb-20 md:pt-14">
      <div className="flex flex-col gap-sm">
        <h1 className="font-heading text-3xl/3xl font-semibold tracking-tight md:text-[48px]/[52px]">
          All episodes
        </h1>
        <p className="text-base/base text-muted md:text-[17px]/[26px]">Two a week, newest first.</p>
      </div>

      {groupByMonth(episodes).map((month) => (
        <section key={month.key} aria-labelledby={`month-${month.key}`}>
          <h2
            id={`month-${month.key}`}
            className="border-b-2 border-link pb-3 text-sm/[18px] font-semibold tracking-caps text-link uppercase"
          >
            {month.label}
          </h2>
          <ul>
            {month.episodes.map((episode) => (
              <li key={episode.slug} className="border-b border-line">
                <Link
                  to="/episodes/$slug"
                  params={{ slug: episode.slug }}
                  className="group flex items-center gap-md py-md sm:gap-lg sm:py-5"
                >
                  {/* A small cover: the colour and date, no title. */}
                  <div
                    aria-hidden
                    className={`flex h-13 w-24 shrink-0 items-end rounded-md border border-cover-edge p-1.5 sm:h-18 sm:w-32 sm:p-sm dark:border-transparent ${coverColour(episode.date)}`}
                  >
                    <span className="rounded-[2px] bg-[#10214A] px-[5px] py-0.5 font-brand text-[11px]/[13px] font-bold text-[#FFFFFF] uppercase sm:text-xs/[14px]">
                      {tagDate.format(new Date(episode.date))}
                    </span>
                  </div>
                  <div className="flex grow flex-col gap-1.5">
                    <h3 className="font-heading text-lg/base font-semibold group-hover:underline sm:text-[22px]/[28px]">
                      {episode.title}
                    </h3>
                    {episode.storyTitles.length > 0 && (
                      <p className="text-sm/sm text-muted max-sm:hidden">
                        {episode.storyTitles.join(' · ')}
                      </p>
                    )}
                    <p className="text-sm/sm text-muted sm:hidden">
                      {dayAndMonth.format(new Date(episode.date))}
                    </p>
                  </div>
                  <p className="w-30 shrink-0 text-right text-sm/sm text-muted max-sm:hidden">
                    {dayAndMonth.format(new Date(episode.date))}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}

      {pageCount > 1 && <Pagination page={page} pageCount={pageCount} />}
    </main>
  );
}

// Page 1 is plain /episodes, so it has one address.
function searchFor(page: number) {
  return page > 1 ? { page } : {};
}

const pageButton =
  'flex h-11 items-center justify-center rounded-md border border-line px-md text-[15px]/[18px] font-medium max-sm:flex-1';

function Pagination({ page, pageCount }: { page: number; pageCount: number }) {
  return (
    <nav aria-label="Pages" className="flex flex-col gap-3 pt-sm">
      <div className="flex items-center justify-between gap-3">
        {page > 1 ? (
          <Link to="/episodes" search={searchFor(page - 1)} className={pageButton}>
            ← Newer<span className="max-sm:hidden"> episodes</span>
          </Link>
        ) : (
          <span className="max-sm:flex-1" />
        )}

        <ol className="flex gap-1.5 max-sm:hidden">
          {pageNumbers(page, pageCount).map((item, index) =>
            item === '…' ? (
              <li key={`gap-${index}`} className="px-1 py-1.5 text-[15px]/[20px] text-muted">
                …
              </li>
            ) : (
              <li key={item}>
                {/* The current page isn't a link: there's nowhere to go. */}
                {item === page ? (
                  <span
                    aria-current="page"
                    className="block rounded-md bg-text px-2.5 py-1.5 text-[15px]/[20px] font-semibold text-bg"
                  >
                    {item}
                  </span>
                ) : (
                  <Link
                    to="/episodes"
                    search={searchFor(item)}
                    className="block px-2.5 py-1.5 text-[15px]/[20px] text-link underline"
                  >
                    {item}
                  </Link>
                )}
              </li>
            ),
          )}
        </ol>

        {page < pageCount ? (
          <Link to="/episodes" search={searchFor(page + 1)} className={pageButton}>
            Older<span className="max-sm:hidden"> episodes</span> →
          </Link>
        ) : (
          <span className="max-sm:flex-1" />
        )}
      </div>
      <p className="text-center text-sm/sm text-muted sm:hidden">
        Page {page} of {pageCount}
      </p>
    </nav>
  );
}
