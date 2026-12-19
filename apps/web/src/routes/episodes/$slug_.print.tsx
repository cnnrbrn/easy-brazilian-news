import { createFileRoute } from '@tanstack/react-router';

import { Logo } from '../../components/logo';
import { fetchEpisode } from '../../lib/fetch-episode';
import { formatDate } from '../../lib/format';
import { pageHead, SITE_URL } from '../../lib/seo';
import { type Story, type TranscriptWord, toStories } from '../../lib/stories';

// The page Chromium prints to make the episode's PDF. Nothing links to it, and it's noindex.
// `$slug_` keeps it out of the episode page's layout, so it isn't nested inside it.
export const Route = createFileRoute('/episodes/$slug_/print')({
  // ?theme=dark for the dark PDF. Anything else is light. The root layout sets the class.
  validateSearch: (search): { theme?: 'dark' } => {
    if (search.theme === 'dark') return { theme: 'dark' };
    return {};
  },
  loader: ({ params }) => fetchEpisode({ data: params.slug }),
  head: ({ loaderData, params }) => {
    if (!loaderData) return {};

    return pageHead({
      title: `${loaderData.title} | Easy Brazilian News`,
      path: `/episodes/${params.slug}/print`,
      noindex: true,
    });
  },
  staticData: { isPrintPage: true },
  component: PrintPage,
});

function joinWords(words: TranscriptWord[]) {
  return words.map((word) => word.text).join(' ');
}

// "1. Title" for each story, or null for one with no title. Only titled stories are numbered,
// matching the summary's list.
function storyHeadings(stories: Story[]) {
  const headings: (string | null)[] = [];
  let titleNumber = 0;

  for (const story of stories) {
    if (story.titleWords.length === 0) {
      headings.push(null);
    } else {
      titleNumber += 1;
      headings.push(`${titleNumber}. ${joinWords(story.titleWords)}`);
    }
  }

  return headings;
}

// 794px is A4's width. The padding is the PDF's page margin.
function PrintPage() {
  const episode = Route.useLoaderData();
  const stories = toStories(episode.words ?? []);
  const episodeUrl = `${SITE_URL}/episodes/${episode.slug}`;

  const headings = storyHeadings(stories);

  return (
    <main className="mx-auto max-w-[794px] px-3xl pt-14 pb-10">
      <header className="flex items-center justify-between border-b border-line pb-md">
        <Logo size="small" />
        <p className="text-[12px]/[16px] text-muted">{formatDate(episode.date)}</p>
      </header>

      <h1 className="mt-10 font-heading text-2xl/2xl font-semibold tracking-tight">
        {episode.title}
      </h1>

      {(episode.summary || episode.storyTitles.length > 0) && (
        <section className="mt-7 flex flex-col gap-2.5 rounded-b-md border-t-[3px] border-link bg-surface px-lg py-5">
          <h2 className="text-[11px]/[16px] font-semibold tracking-caps text-link uppercase">
            Summary
          </h2>
          {episode.summary && (
            <div
              className="text-[13px]/[20px] [&_strong]:font-semibold [&_ul]:list-disc [&_ul]:pl-lg [&>*+*]:mt-2"
              // Safe as HTML: the API cleans it before saving.
              dangerouslySetInnerHTML={{ __html: episode.summary }}
            />
          )}
          {episode.storyTitles.length > 0 && (
            <ol className="flex flex-col gap-0.5 text-[13px]/[20px] font-medium">
              {episode.storyTitles.map((storyTitle, index) => (
                <li key={storyTitle}>
                  {index + 1}. {storyTitle}
                </li>
              ))}
            </ol>
          )}
        </section>
      )}

      <div className="mt-9 flex flex-col gap-7" lang="pt-BR">
        {stories.map((story, index) => (
          <section key={index} className="flex flex-col gap-sm">
            {headings[index] && (
              <h2 className="font-heading text-[22px]/[28px] font-semibold">{headings[index]}</h2>
            )}
            <p className="text-base/xl">{joinWords(story.bodyWords)}</p>
          </section>
        ))}
      </div>

      <div className="mt-7 flex flex-col gap-xs border-t border-line pt-5 text-[13px]/[20px]">
        <p className="font-semibold">Watch it with every word highlighted</p>
        {/* wrap-anywhere: the URL has no spaces, so it would run off the page. */}
        <a href={episodeUrl} className="text-link underline wrap-anywhere">
          {episodeUrl.replace('https://', '')}
        </a>
      </div>
    </main>
  );
}
