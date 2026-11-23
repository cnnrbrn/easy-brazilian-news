import type { Word } from '@ebn/contracts';
import { describe, expect, it } from 'vitest';

import { storyTitles } from './story-titles';

function word(text: string, title?: true): Word {
  return { text, start: 0, end: 0, title };
}

describe('storyTitles', () => {
  it('joins each run of title words into one title', () => {
    const words = [
      word('Eleições', true),
      word('em', true),
      word('São', true),
      word('Paulo', true),
      word('Hoje'),
      word('votamos.'),
      word('Chuva', true),
      word('no', true),
      word('Sul', true),
      word('Choveu.'),
    ];

    expect(storyTitles(words)).toEqual(['Eleições em São Paulo', 'Chuva no Sul']);
  });

  it('keeps a title at the very end', () => {
    expect(storyTitles([word('Olá.'), word('Fim', true)])).toEqual(['Fim']);
  });

  it('returns no titles before the audio exists', () => {
    expect(storyTitles(null)).toEqual([]);
  });
});
