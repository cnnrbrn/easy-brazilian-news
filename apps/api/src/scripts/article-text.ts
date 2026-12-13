import { Readability } from '@mozilla/readability';
import { parseHTML } from 'linkedom';

// Some sites refuse requests without a browser-like user agent.
export const USER_AGENT = 'Mozilla/5.0 (X11; Linux x86_64) Feedreader';
const TIMEOUT_MS = 15_000;

// Block tags end a line, so paragraphs stay apart once the tags are gone.
const BLOCK_END = /<\/(p|div|h[1-6]|li|blockquote|tr)>|<br\s*\/?>/gi;

/** Plain text from HTML, one paragraph per line. */
export function htmlToText(html: string): string {
  const { document } = parseHTML(
    `<!DOCTYPE html><html><body>${html.replace(BLOCK_END, '$&\n')}</body></html>`,
  );
  const text: string = document.body.textContent ?? '';
  return text
    .split('\n')
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter((line) => line !== '')
    .join('\n');
}

export async function fetchText(url: string): Promise<string> {
  const response = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  return response.text();
}

/** The article's title and text, without the menus, ads and comments around it. */
export async function fetchArticle(url: string): Promise<{ title: string; text: string }> {
  const { document } = parseHTML(await fetchText(url));
  const article = new Readability(document).parse();
  if (!article?.content) throw new Error(`No article text found on ${url}`);
  return { title: article.title ?? '', text: htmlToText(article.content) };
}
