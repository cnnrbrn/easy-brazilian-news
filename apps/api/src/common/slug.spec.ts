import { slugify } from '@ebn/contracts';
import { describe, expect, it } from 'vitest';

describe('slugify', () => {
  it('lowercases and joins words with hyphens', () => {
    expect(slugify('Bolsonaro Condenado')).toBe('bolsonaro-condenado');
  });

  it('strips Portuguese diacritics rather than dropping the letters', () => {
    expect(slugify('Ação no Congresso')).toBe('acao-no-congresso');
    expect(slugify('Eleições em São Paulo')).toBe('eleicoes-em-sao-paulo');
  });

  it('collapses runs of punctuation and whitespace into one hyphen', () => {
    expect(slugify('Brasil  vs.  Argentina')).toBe('brasil-vs-argentina');
  });

  it('does not leave leading or trailing hyphens', () => {
    expect(slugify('  "Reforma tributária"  ')).toBe('reforma-tributaria');
  });

  it('keeps digits', () => {
    expect(slugify('Inflação cai 2% em 2026')).toBe('inflacao-cai-2-em-2026');
  });

  it('returns an empty string when nothing survives', () => {
    expect(slugify('!!!')).toBe('');
  });
});
