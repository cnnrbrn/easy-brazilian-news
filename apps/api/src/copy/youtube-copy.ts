import type { Word, WrittenYoutubeCopy } from '@ebn/contracts';
import sanitizeHtml from 'sanitize-html';

import { PAUSE } from '../audio/word-timings';

const EPISODE_URL = 'https://easybraziliannews.com/episodes/';

const COUNT_WORDS = ['One', 'Two', 'Three', 'Four', 'Five'];

export type YoutubeCopySource = {
  prefix: string;
  // One per story, in script order, written by the LLM.
  englishTitles: string[];
  // The saved summary, as cleaned HTML.
  summary: string;
  slug: string;
  script: string;
  words: Word[];
};

/** Builds both fields. The LLM only writes the English titles, so the times and links are exact. */
export function buildYoutubeCopy(source: YoutubeCopySource): WrittenYoutubeCopy {
  const { prefix, englishTitles, summary, slug, script, words } = source;

  return {
    youtubeTitle: `${prefix}: ${joinWithAnd(englishTitles)}`,
    youtubeDescription: [
      `${storyCount(englishTitles.length)} from Brazil in slow, clear Portuguese, for learners.`,
      summaryText(summary),
      `Full transcript and English summary: ${EPISODE_URL}${slug}`,
      chapters(englishTitles, script, words).join('\n'),
      'The voice is AI-generated.',
      '#BrazilianPortuguese #LearnPortuguese #PortugueseListening',
    ].join('\n\n'),
  };
}

// "A, B and C"
function joinWithAnd(items: string[]): string {
  const last = items.at(-1) ?? '';
  if (items.length < 2) return last;

  return `${items.slice(0, -1).join(', ')} and ${last}`;
}

function storyCount(count: number): string {
  const countWord = COUNT_WORDS[count - 1] ?? String(count);
  return count === 1 ? `${countWord} news story` : `${countWord} news stories`;
}

/** The summary as plain text, one blank line between paragraphs. */
export function summaryText(html: string): string {
  const withLineBreaks = html
    .replace(/<\/p>/g, '\n\n')
    .replace(/<br\s*\/?>/g, '\n')
    .replace(/<li>/g, '- ')
    .replace(/<\/li>/g, '\n');

  const text = sanitizeHtml(withLineBreaks, { allowedTags: [], allowedAttributes: {} });

  // sanitize-html escapes these in the text it returns.
  return text
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * YouTube chapters: Intro at 0:00, each story where its title is read, and Goodbye where the
 * script's last line starts.
 */
export function chapters(englishTitles: string[], script: string, words: Word[]): string[] {
  const lines = ['0:00 Intro'];

  storyStarts(words).forEach((start, index) => {
    lines.push(`${timestamp(start)} ${englishTitles[index] ?? ''}`);
  });

  const goodbye = goodbyeStart(script, words);
  if (goodbye !== null) lines.push(`${timestamp(goodbye)} Goodbye`);

  return lines;
}

// The first word of each run of title words.
function storyStarts(words: Word[]): number[] {
  const starts: number[] = [];
  let previousWasTitle = false;

  for (const word of words) {
    const isTitle = word.title === true;
    if (isTitle && !previousWasTitle) starts.push(word.start);
    previousWasTitle = isTitle;
  }

  return starts;
}

// Words are the script split on whitespace, without the "--" pauses, so the last line's words
// are the last words.
function goodbyeStart(script: string, words: Word[]): number | null {
  const lastLineWords = script
    .split('\n')
    .map((line) => line.split(/\s+/).filter((token) => token !== '' && !PAUSE.test(token)))
    .filter((lineWords) => lineWords.length > 0)
    .at(-1);

  if (!lastLineWords) return null;

  return words[words.length - lastLineWords.length]?.start ?? null;
}

// "4:05". Chapters round down, so they never start after the title is read.
function timestamp(seconds: number): string {
  const whole = Math.floor(seconds);
  const minutes = Math.floor(whole / 60);
  const rest = String(whole % 60).padStart(2, '0');

  return `${minutes}:${rest}`;
}
