import type { PublicEpisodePage } from '@ebn/contracts';
import { createFileRoute } from '@tanstack/react-router';

import { fetchFromApi } from '../lib/api';
import { SITE_URL } from '../lib/seo';

async function fetchEpisodePage(page: number) {
  const res = await fetchFromApi(`/api/episodes?page=${page}`);
  if (!res.ok) throw new Error(`Episodes request failed with ${res.status}`);

  const episodePage: PublicEpisodePage = await res.json();
  return episodePage;
}

// The list is paged, so page 1 says how many more pages to read.
async function fetchAllSlugs() {
  const firstPage = await fetchEpisodePage(1);
  const pages = [firstPage];
  for (let page = 2; page <= firstPage.pageCount; page++) {
    pages.push(await fetchEpisodePage(page));
  }

  return pages.flatMap((episodePage) => episodePage.episodes.map((episode) => episode.slug));
}

// Only pages worth a search result: the noindex placeholders and later list pages stay out.
// Slugs are only a-z, 0-9 and hyphens, so nothing needs escaping for XML.
export const Route = createFileRoute('/sitemap.xml')({
  server: {
    handlers: {
      GET: async () => {
        const slugs = await fetchAllSlugs();
        const paths = ['/', '/episodes', ...slugs.map((slug) => `/episodes/${slug}`)];
        const urls = paths.map((path) => `  <url><loc>${SITE_URL}${path}</loc></url>`);

        const xml = [
          '<?xml version="1.0" encoding="UTF-8"?>',
          '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
          ...urls,
          '</urlset>',
        ].join('\n');

        return new Response(xml, { headers: { 'Content-Type': 'application/xml' } });
      },
    },
  },
});
