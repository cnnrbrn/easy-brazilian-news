import { describe, expect, it } from 'vitest';

import { mainStory, thumbnailDate, thumbnailPrompt } from './thumbnail-prompt';

describe('mainStory', () => {
  it('takes the first story, from its title to the next one', () => {
    const script = 'Olá!\n# Chuva no Sul\nChoveu muito.\n# Parque novo\nAbriu hoje.';

    expect(mainStory(script)).toBe('# Chuva no Sul\nChoveu muito.');
    expect(mainStory('Só uma história.')).toBe('Só uma história.');
  });
});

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
      story: '# Deslizamentos em Petrópolis\nChoveu muito.',
    });

    expect(prompt).toContain('"LANDSLIDES IN PETRÓPOLIS"');
    expect(prompt).toContain('"18 NOV"');
    expect(prompt).toContain('#F2967A');
  });
});
