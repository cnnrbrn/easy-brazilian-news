import type { Word } from '@ebn/contracts';
import { describe, expect, it } from 'vitest';

import { toStories } from './stories';

function word(text: string, title?: true): Word {
  return { text, start: 0, end: 0, title };
}

describe('toStories', () => {
  it('starts a new story at each title', () => {
    const words = [
      word('Chuva', true),
      word('no', true),
      word('Sul', true),
      word('Choveu'),
      word('muito.'),
      word('Parque', true),
      word('Abriu.'),
    ];

    expect(toStories(words)).toEqual([
      {
        anchor: 'story-1',
        titleWords: [
          { text: 'Chuva', index: 0 },
          { text: 'no', index: 1 },
          { text: 'Sul', index: 2 },
        ],
        bodyWords: [
          { text: 'Choveu', index: 3 },
          { text: 'muito.', index: 4 },
        ],
      },
      {
        anchor: 'story-2',
        titleWords: [{ text: 'Parque', index: 5 }],
        bodyWords: [{ text: 'Abriu.', index: 6 }],
      },
    ]);
  });

  it('keeps words before the first title as a story with no title', () => {
    expect(toStories([word('Olá.'), word('Chuva', true), word('Choveu.')])).toEqual([
      { anchor: null, titleWords: [], bodyWords: [{ text: 'Olá.', index: 0 }] },
      {
        anchor: 'story-1',
        titleWords: [{ text: 'Chuva', index: 1 }],
        bodyWords: [{ text: 'Choveu.', index: 2 }],
      },
    ]);
  });
});
