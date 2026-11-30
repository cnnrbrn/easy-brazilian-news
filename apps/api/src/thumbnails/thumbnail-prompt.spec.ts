import { describe, expect, it } from 'vitest';

import { thumbnailDate, thumbnailPrompt } from './thumbnail-prompt';

describe('thumbnailDate', () => {
  it('gives the day without a leading zero and the short month', () => {
    expect(thumbnailDate('2026-11-06')).toBe('6 NOV');
    expect(thumbnailDate('2026-12-31')).toBe('31 DEC');
  });
});

describe('thumbnailPrompt', () => {
  it('puts the headline in capitals, the date and the colour into the prompt', () => {
    const prompt = thumbnailPrompt({
      title: 'Landslides in Petrópolis',
      date: '2026-11-18',
      colour: 'coral',
      subject: 'one object that belongs to the story',
    });

    expect(prompt).toContain('"LANDSLIDES IN PETRÓPOLIS"');
    expect(prompt).toContain('"18 NOV"');
    expect(prompt).toContain('#F2967A');
  });
});
