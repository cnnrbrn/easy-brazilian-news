// What slugify returns, and all a slug saved by hand may contain.
export const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/**
 * Turns an episode title into a URL slug. Shared, so the admin's From title matches the API.
 *
 * Portuguese titles carry diacritics that must not survive into a URL, so the
 * string is decomposed (NFD) and the combining marks stripped before anything
 * else happens: "ação" becomes "acao", not "a-o".
 */
export function slugify(title: string): string {
  return title
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
