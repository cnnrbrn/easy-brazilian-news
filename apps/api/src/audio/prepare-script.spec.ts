import { describe, expect, it } from 'vitest';

import { prepareScript } from './prepare-script';

describe('prepareScript', () => {
  it('strips the title markers and returns where each title sits in the cleaned text', () => {
    const { text, titles } = prepareScript('# Terremoto\nTremeu tudo.\n# Eleições\nHoje.');

    expect(text).toBe('Terremoto\nTremeu tudo.\nEleições\nHoje.');
    expect(titles.map(({ start, end }) => text.slice(start, end))).toEqual([
      'Terremoto',
      'Eleições',
    ]);
  });
});
