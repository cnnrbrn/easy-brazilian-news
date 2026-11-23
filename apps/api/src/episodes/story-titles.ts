import type { Word } from '@ebn/contracts';

// Each run of title-flagged words is one story's title, in script order.
export function storyTitles(words: Word[] | null): string[] {
  const titles: string[] = [];
  let current: string[] = [];

  for (const word of words ?? []) {
    if (word.title) {
      current.push(word.text);
    } else if (current.length > 0) {
      titles.push(current.join(' '));
      current = [];
    }
  }

  if (current.length > 0) titles.push(current.join(' '));

  return titles;
}
