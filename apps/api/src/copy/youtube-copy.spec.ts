import type { Word } from '@ebn/contracts';
import { describe, expect, it } from 'vitest';

import { buildYoutubeCopy, chapters, summaryText } from './youtube-copy';

function word(text: string, start: number, title?: true): Word {
  return { text, start, end: start + 0.4, title };
}

const script = [
  'Olá! Bem-vindos. -- -- --',
  '# Chuva no Sul',
  'Choveu muito. -- -- --',
  '# Eleições',
  'Hoje votamos. -- -- --',
  'Por hoje é só. Tchau! -- -- --',
].join('\n');

const words = [
  word('Olá!', 0.2),
  word('Bem-vindos.', 0.9),
  word('Chuva', 12.6, true),
  word('no', 13, true),
  word('Sul', 13.3, true),
  word('Choveu', 14),
  word('muito.', 14.5),
  word('Eleições', 65.95, true),
  word('Hoje', 67),
  word('votamos.', 67.5),
  word('Por', 245.1),
  word('hoje', 245.4),
  word('é', 245.7),
  word('só.', 245.9),
  word('Tchau!', 246.5),
];

describe('chapters', () => {
  it('starts each story at its title and Goodbye at the last line, rounding down', () => {
    expect(chapters(['Rain in the South', 'Elections'], script, words)).toEqual([
      '0:00 Intro',
      '0:12 Rain in the South',
      '1:05 Elections',
      '4:05 Goodbye',
    ]);
  });
});

describe('summaryText', () => {
  it('turns the HTML into plain paragraphs', () => {
    expect(
      summaryText('<p>It rained &amp; <strong>flooded</strong>.</p><p>People voted.</p>'),
    ).toBe('It rained & flooded.\n\nPeople voted.');
  });
});

describe('buildYoutubeCopy', () => {
  it('builds the title and the description in order', () => {
    const copy = buildYoutubeCopy({
      prefix: 'Slow Portuguese News',
      englishTitles: ['Rain in the South', 'Elections'],
      summary: '<p>It rained.</p>',
      slug: '2026-12-12-chuva',
      script,
      words,
    });

    expect(copy.youtubeTitle).toBe('Slow Portuguese News: Rain in the South and Elections');
    expect(copy.youtubeDescription).toBe(
      [
        'Two news stories from Brazil in slow, clear Portuguese, for learners.',
        'It rained.',
        'Full transcript and English summary: https://easybraziliannews.com/episodes/2026-12-12-chuva',
        '0:00 Intro\n0:12 Rain in the South\n1:05 Elections\n4:05 Goodbye',
        'The voice is AI-generated.',
        '#BrazilianPortuguese #LearnPortuguese #PortugueseListening',
      ].join('\n\n'),
    );
  });

  it('joins three titles with commas and "and"', () => {
    const copy = buildYoutubeCopy({
      prefix: 'Slow Portuguese News',
      englishTitles: ['Big Tech', 'Mercosur', 'Indigenous Lands'],
      summary: '<p>x</p>',
      slug: 's',
      script,
      words,
    });

    expect(copy.youtubeTitle).toBe('Slow Portuguese News: Big Tech, Mercosur and Indigenous Lands');
  });
});
