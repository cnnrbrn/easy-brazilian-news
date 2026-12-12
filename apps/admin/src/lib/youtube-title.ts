import { youtubeTitlePrefixes, type YoutubeTitlePrefix } from '@ebn/contracts';

/** The prefix a saved title starts with, so the dropdown shows it. The first one if none. */
export function prefixOf(title: string): YoutubeTitlePrefix {
  const found = youtubeTitlePrefixes.find((prefix) => title.startsWith(`${prefix}: `));
  return found ?? youtubeTitlePrefixes[0];
}

/** Puts the new prefix in place of the old one. A title that doesn't start with it is left alone. */
export function swapPrefix(title: string, from: string, to: string): string {
  if (!title.startsWith(`${from}: `)) return title;

  return `${to}: ${title.slice(from.length + 2)}`;
}
