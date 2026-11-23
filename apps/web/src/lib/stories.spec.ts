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
      { anchor: 'story-1', title: 'Chuva no Sul', text: 'Choveu muito.' },
      { anchor: 'story-2', title: 'Parque', text: 'Abriu.' },
    ]);
  });

  it('keeps words before the first title as a story with no title', () => {
    expect(toStories([word('Olá.'), word('Chuva', true), word('Choveu.')])).toEqual([
      { anchor: null, title: null, text: 'Olá.' },
      { anchor: 'story-1', title: 'Chuva', text: 'Choveu.' },
    ]);
  });
});
