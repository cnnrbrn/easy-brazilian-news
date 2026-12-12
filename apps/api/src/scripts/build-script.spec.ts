import { describe, expect, it } from 'vitest';

import { buildScript, type Story } from './build-script';

const rain: Story = { title: 'Chuva no Sul', sentences: ['Choveu muito.', 'Muitas casas caíram.'] };
const fire: Story = { title: 'Fogo na Amazônia', sentences: ['O fogo não para.'] };

describe('buildScript', () => {
  it('adds the intro, the titles, the pauses and the outro', () => {
    expect(buildScript([rain, fire])).toBe(
      [
        'Olá. -- Bem-vindos às notícias do Brasil em português fácil. -- Esta semana temos duas notícias para você. -- -- --',
        '# Chuva no Sul --\nChoveu muito. -- Muitas casas caíram. -- -- --',
        '# Fogo na Amazônia --\nO fogo não para. -- -- --',
        'Por hoje é só. -- Obrigado por ouvir. -- Em easybraziliannews.com você encontra a transcrição e um resumo em inglês. -- Tudo grátis.',
      ].join('\n\n'),
    );
  });

  it.each([
    [1, 'uma notícia'],
    [3, 'três notícias'],
    [4, 'quatro notícias'],
  ])('says how many stories there are: %i is "%s"', (count, words) => {
    const stories = Array.from({ length: count }, () => rain);

    expect(buildScript(stories)).toContain(`Esta semana temos ${words} para você.`);
  });
});
