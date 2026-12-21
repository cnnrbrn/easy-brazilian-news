// Any address the browser would treat as this site works as a base: only the origin is compared.
const THIS_SITE = 'https://easybraziliannews.com';

// Returns the path if it stays on this site, or null. Checking for a leading "/" isn't enough:
// browsers read "//evil.com" and "/\evil.com" as other sites, and drop tabs, so "/\t/evil.com"
// becomes "//evil.com". Parsing it the way the browser will catches all of them.
export function safeRedirectPath(value: unknown): string | null {
  if (typeof value !== 'string' || !value.startsWith('/')) return null;

  let url: URL;
  try {
    url = new URL(value, THIS_SITE);
  } catch {
    // Throws on addresses no browser could open, such as "//[".
    return null;
  }
  if (url.origin !== THIS_SITE) return null;

  return `${url.pathname}${url.search}${url.hash}`;
}
