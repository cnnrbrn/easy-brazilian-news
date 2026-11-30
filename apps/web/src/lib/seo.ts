import type { AnyRouteMatch } from '@tanstack/react-router';

// The live address, also in dev: a canonical link always names the real page.
export const SITE_URL = 'https://easybraziliannews.com';

// Pages without their own description use this one.
export const SITE_DESCRIPTION =
  'Short news stories from Brazil, read slowly in easy Brazilian Portuguese, with a transcript to follow along.';

type MetaTag = NonNullable<AnyRouteMatch['meta']>[number];

// The router writes this as an escaped <script type="application/ld+json"> tag. React's <meta>
// type doesn't list the key the router looks for, so the cast is needed.
export function jsonLdTag(data: Record<string, unknown>) {
  return { 'script:ld+json': data } as MetaTag;
}

const organisation = { '@type': 'Organization', name: 'Easy Brazilian News', url: SITE_URL };

type NewsArticleOptions = {
  headline: string;
  path: string;
  date: string;
  description: string | null;
  // An absolute URL. Google wants one to show the article with a picture.
  image?: string | null;
};

// schema.org structured data, so Google reads the headline, date and language instead of guessing.
export function newsArticle({ headline, path, date, description, image }: NewsArticleOptions) {
  return {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    headline,
    // undefined, not null, so JSON.stringify leaves the key out.
    description: description ?? undefined,
    image: image ? [image] : undefined,
    // Google wants a time and timezone. Brasília time, UTC-3 all year since Brazil dropped DST.
    datePublished: `${date}T00:00:00-03:00`,
    inLanguage: 'pt-BR',
    url: `${SITE_URL}${path}`,
    author: organisation,
    publisher: organisation,
  };
}

type Breadcrumb = { name: string; path: string };

// Mirrors the breadcrumb shown on the page; Google can show it in results instead of the URL.
export function breadcrumbList(crumbs: Breadcrumb[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((crumb, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: crumb.name,
      item: `${SITE_URL}${crumb.path}`,
    })),
  };
}

type PageHeadOptions = {
  title: string;
  path: string;
  // For link previews, which show the site name next to it. Defaults to the title.
  shareTitle?: string;
  // Without one, the root's site-wide description stays.
  description?: string | null;
  type?: 'website' | 'article';
  // An absolute URL to a 1280x720 picture for link previews.
  image?: string | null;
  // Keeps an empty page out of search results until it's built.
  noindex?: boolean;
};

// The title, canonical and Open Graph tags for one page, so they always agree.
export function pageHead({
  title,
  path,
  shareTitle,
  description,
  type = 'website',
  image,
  noindex = false,
}: PageHeadOptions) {
  // Google and link previews both want an absolute URL.
  const url = `${SITE_URL}${path}`;

  const meta: NonNullable<AnyRouteMatch['meta']> = [
    { title },
    { property: 'og:title', content: shareTitle ?? title },
    { property: 'og:type', content: type },
    { property: 'og:url', content: url },
  ];

  if (description) {
    meta.push({ name: 'description', content: description });
    meta.push({ property: 'og:description', content: description });
  }

  if (image) {
    meta.push({ property: 'og:image', content: image });
    // The size up front, so previews can lay out before the image downloads.
    meta.push({ property: 'og:image:width', content: '1280' });
    meta.push({ property: 'og:image:height', content: '720' });
    // X reads Open Graph for the rest, but only shows a big picture when asked.
    meta.push({ name: 'twitter:card', content: 'summary_large_image' });
  }

  if (noindex) {
    meta.push({ name: 'robots', content: 'noindex' });
    // No canonical: it asks Google to index this URL, which contradicts noindex.
    return { meta, links: [] };
  }

  // <link> tags aren't de-duplicated like <meta> tags, so only pages add a canonical, never the root.
  return { meta, links: [{ rel: 'canonical', href: url }] };
}
