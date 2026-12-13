import { XMLParser } from 'fast-xml-parser';

import { fetchText, htmlToText } from './article-text';

export type Article = {
  title: string;
  url: string;
  site: string;
  published: Date | null;
  summary: string;
  // Some feeds carry the whole article. Null: fetch the page for it.
  fullText: string | null;
};

// Where the saved sites keep their feeds: WordPress uses /feed/, Drupal /rss.xml, SPIP
// (Esquerda Diário) /spip.php?page=backend.
const FEED_PATHS = ['/feed/', '/rss.xml', '/rss', '/spip.php?page=backend'];
// Older items aren't news for a weekly episode. Some feeds haven't changed in years.
const RECENT_DAYS = 7;
const SUMMARY_CHARACTERS = 300;

const parser = new XMLParser({
  ignoreAttributes: false,
  isArray: (name) => name === 'item' || name === 'entry',
});

// A tag's text, whether the parser gave a string, a number or an object with attributes.
function textOf(value: unknown): string {
  if (typeof value === 'string') return value;
  if (typeof value === 'number') return String(value);
  if (value && typeof value === 'object' && '#text' in value) return textOf(value['#text']);
  return '';
}

// Atom links are attributes: <link href="..." rel="alternate"/>.
function atomLink(value: unknown): string {
  const links = Array.isArray(value) ? value : [value];
  for (const link of links) {
    if (link && typeof link === 'object' && '@_href' in link) {
      const rel = '@_rel' in link ? link['@_rel'] : 'alternate';
      if (rel === 'alternate') return textOf(link['@_href']);
    }
  }
  return '';
}

function dateOf(value: unknown): Date | null {
  const date = new Date(textOf(value));
  return Number.isNaN(date.getTime()) ? null : date;
}

type FeedEntry = Record<string, unknown>;

function toArticle(entry: FeedEntry, site: string): Article {
  const fullHtml = textOf(entry['content:encoded']) || textOf(entry.content);
  const summary = htmlToText(textOf(entry.description) || textOf(entry.summary));
  return {
    title: htmlToText(textOf(entry.title)),
    url: (textOf(entry.link) || atomLink(entry.link)).trim(),
    site,
    // SPIP puts the date in <dc:date>.
    published: dateOf(entry.pubDate ?? entry.published ?? entry.updated ?? entry['dc:date']),
    summary: summary.slice(0, SUMMARY_CHARACTERS),
    fullText: fullHtml ? htmlToText(fullHtml) : null,
  };
}

/** The articles in an RSS or Atom feed. Throws when the text isn't a feed. */
export function parseFeed(xml: string, site: string): Article[] {
  const feed: unknown = parser.parse(xml);
  if (!feed || typeof feed !== 'object') throw new Error('Not a feed');

  let entries: FeedEntry[] = [];
  if ('rss' in feed) {
    const rss = feed.rss as { channel?: { item?: FeedEntry[] } };
    entries = rss.channel?.item ?? [];
  } else if ('feed' in feed) {
    entries = (feed.feed as { entry?: FeedEntry[] }).entry ?? [];
  } else {
    throw new Error('Not a feed');
  }
  return entries.map((entry) => toArticle(entry, site)).filter((article) => article.url !== '');
}

// "https://www.site.com/" and "site.com" are the same saved site.
function hostOf(site: string): string {
  return site
    .trim()
    .replace(/^https?:\/\//, '')
    .replace(/\/.*$/, '');
}

async function readSite(site: string): Promise<Article[] | null> {
  const host = hostOf(site);
  for (const path of FEED_PATHS) {
    try {
      return parseFeed(await fetchText(`https://${host}${path}`), host);
    } catch {
      // Not at this path: try the next one.
    }
  }
  return null;
}

export function isRecent(article: Article, now: Date): boolean {
  if (!article.published) return false;
  const age = now.getTime() - article.published.getTime();
  // A day ahead allows for time zones.
  return age < RECENT_DAYS * 24 * 60 * 60 * 1000 && age > -24 * 60 * 60 * 1000;
}

/** This week's articles from every saved site that has a feed, newest first. */
export async function readFeeds(
  sites: string[],
  now = new Date(),
): Promise<{ articles: Article[]; sitesWithoutFeed: string[] }> {
  const results = await Promise.all(sites.map(readSite));
  const articles: Article[] = [];
  const sitesWithoutFeed: string[] = [];

  sites.forEach((site, index) => {
    const siteArticles = results[index];
    if (!siteArticles) {
      sitesWithoutFeed.push(site);
      return;
    }
    articles.push(...siteArticles.filter((article) => isRecent(article, now)));
  });

  articles.sort(
    (first, second) => (second.published?.getTime() ?? 0) - (first.published?.getTime() ?? 0),
  );
  return { articles, sitesWithoutFeed };
}
