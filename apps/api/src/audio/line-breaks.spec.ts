import type { Word } from '@ebn/contracts';
import { describe, expect, it } from 'vitest';

import { findLineBreaks } from './line-breaks';

function toTestWords(texts: string[]): Word[] {
  return texts.map((text, index) => ({ text, start: index, end: index + 1 }));
}

// 49 characters plus the space makes each word 50, against a limit of 200.
function longWord(ending = '') {
  return 'a'.repeat(49 - ending.length) + ending;
}

describe('findLineBreaks', () => {
  it('breaks after every sentence, but not after the last word', () => {
    const words = toTestWords(['Oi.', 'Tudo', 'bem?', 'Que', 'bom!', 'Tchau.']);
    expect(findLineBreaks(words)).toEqual([0, 2, 4]);
  });

  it('counts a sentence as ended when a closing quote follows the full stop', () => {
    const words = toTestWords(['Ele', 'disse', '«Vamos.»', 'E', 'foram.']);
    expect(findLineBreaks(words)).toEqual([2]);
  });

  it('puts a title on its own screen', () => {
    const words: Word[] = [
      { text: 'Lula', start: 0, end: 1, title: true },
      { text: 'viaja', start: 1, end: 2, title: true },
      { text: 'Ele', start: 2, end: 3 },
      { text: 'foi.', start: 3, end: 4 },
    ];
    expect(findLineBreaks(words)).toEqual([1]);
  });

  // Even word counts, so one word sits exactly at the middle and no test depends on how ties break.
  it('splits a long sentence at its comma, even when another word is nearer the middle', () => {
    // 300 characters. The middle is after index 2, but the comma is at index 3.
    const texts = [longWord(), longWord(), longWord(), longWord(','), longWord(), longWord('.')];
    expect(findLineBreaks(toTestWords(texts))).toEqual([3]);
  });

  it('splits a long sentence with no comma at the word nearest the middle', () => {
    // 300 characters: 150 and 150.
    const texts = [longWord(), longWord(), longWord(), longWord(), longWord(), longWord('.')];
    expect(findLineBreaks(toTestWords(texts))).toEqual([2]);
  });

  it('splits a long sentence that comes after another sentence', () => {
    // The same 300 characters as above, shifted one word along by "Oi.".
    const texts = [longWord(), longWord(), longWord(), longWord(), longWord(), longWord('.')];
    expect(findLineBreaks(toTestWords(['Oi.', ...texts]))).toEqual([0, 3]);
  });

  it('keeps splitting until every part fits', () => {
    // 600 characters: 300 and 300, then each splits into 150 and 150.
    const texts = Array.from({ length: 11 }, () => longWord());
    const words = toTestWords([...texts, longWord('.')]);
    expect(findLineBreaks(words)).toEqual([2, 5, 8]);
  });
});
