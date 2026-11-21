import { describe, expect, it } from 'vitest';

import alignment from './alignment.fixture.json';
import { toWords } from './word-timings';

// Real alignment from one ElevenLabs call on a short Portuguese script.
describe('toWords', () => {
  const words = toWords(alignment);

  it('times each word from its first character start to its last character end', () => {
    expect(words[0]).toEqual({ text: 'Olá.', start: 0, end: 0.778 });
  });

  it('drops "--" pause cues but keeps hyphenated words', () => {
    const texts = words.map((w) => w.text);
    expect(texts).not.toContain('--');
    expect(texts).not.toContain('----');
    expect(texts).toContain('Bem-vindos');
  });

  it('drops a single "-" pause cue', () => {
    const characters = [...'Oi - tudo'];
    const times = characters.map((_, i) => i);
    const result = toWords({
      characters,
      character_start_times_seconds: times,
      character_end_times_seconds: times.map((t) => t + 1),
    });
    expect(result.map((w) => w.text)).toEqual(['Oi', 'tudo']);
  });

  it('flags the words that start inside a title', () => {
    const characters = [...'Terremoto hoje\nTremeu tudo.'];
    const times = characters.map((_, i) => i);
    const result = toWords(
      {
        characters,
        character_start_times_seconds: times,
        character_end_times_seconds: times.map((t) => t + 1),
      },
      [{ start: 0, end: 14 }],
    );
    expect(result.filter((w) => w.title).map((w) => w.text)).toEqual(['Terremoto', 'hoje']);
  });

  it('keeps numbers as typed', () => {
    expect(words.map((w) => w.text)).toContain('50');
  });

  it('ends the last word when the audio ends', () => {
    expect(words.at(-1)).toEqual({ text: 'pessoas.', start: 12.005, end: 13.096 });
  });
});
