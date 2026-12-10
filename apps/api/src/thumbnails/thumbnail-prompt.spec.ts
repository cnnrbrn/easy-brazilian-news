import { describe, expect, it } from 'vitest';

import { mainStory, thumbnailDate, thumbnailPrompt, thumbnailSubjects } from './thumbnail-prompt';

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

describe('thumbnailSubjects', () => {
  it('gives three different subjects without a direction', () => {
    const subjects = thumbnailSubjects();

    expect(subjects).toHaveLength(3);
    expect(new Set(subjects).size).toBe(3);
  });

  it('gives three compositions of what the editor asked for with a direction', () => {
    const subjects = thumbnailSubjects("a judge's gavel");

    expect(subjects).toHaveLength(3);
    expect(subjects).not.toEqual(thumbnailSubjects());
    for (const subject of subjects) expect(subject).toContain('what the editor asks for');
  });

  it('treats an empty direction as none', () => {
    expect(thumbnailSubjects('')).toEqual(thumbnailSubjects());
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

  const base = {
    title: 'New rules for Big Tech',
    date: '2026-12-09',
    colour: 'pink' as const,
    subject: 'one object that belongs to the story',
    story: '# Regras para as big techs\nO STF decidiu.',
  };

  it("adds the editor's direction before the story", () => {
    const prompt = thumbnailPrompt({ ...base, direction: "a judge's gavel, no laptops" });

    const directionAt = prompt.indexOf("a judge's gavel, no laptops");
    expect(directionAt).toBeGreaterThan(-1);
    expect(directionAt).toBeLessThan(prompt.indexOf('The story, in Portuguese'));
  });

  it('adds no direction line when the direction is empty', () => {
    expect(thumbnailPrompt({ ...base, direction: '' })).not.toContain('Direction from the editor');
  });
});
