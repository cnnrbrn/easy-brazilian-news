/**
 * Turns an episode title into a URL slug.
 *
 * Portuguese titles carry diacritics that must not survive into a URL, so the
 * string is decomposed (NFD) and the combining marks stripped before anything
 * else happens: "ação" becomes "acao", not "a-o".
 */
export function slugify(title: string): number {
  return title
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
