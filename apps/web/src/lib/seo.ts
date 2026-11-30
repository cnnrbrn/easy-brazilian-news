// The live address, also in dev: a canonical link always names the real page.
export const SITE_URL = 'https://easybraziliannews.com';

// Pages without their own description use this one.
export const SITE_DESCRIPTION =
  'Short news stories from Brazil, read slowly in easy Brazilian Portuguese, with a transcript to follow along.';

// Google wants an absolute URL. Links aren't de-duplicated like meta, so each page adds one.
export function canonicalLink(path: string) {
  return { rel: 'canonical', href: `${SITE_URL}${path}` };
}
