import { describe, expect, it } from 'vitest';

import { quoteProblems } from './quote-check';

const ARTICLE = `O governo anunciou nesta terça-feira um reajuste de 1.200 reais.
Segundo o ministro, "a medida vale para 3 milhões de famílias".`;

describe('quoteProblems', () => {
  it('passes a quote copied from the article', () => {
    expect(
      quoteProblems(
        'O governo deu um aumento de 1200 reais.',
        'um reajuste de 1.200 reais',
        ARTICLE,
      ),
    ).toEqual([]);
  });

  it('ignores case, curly quotes and line breaks', () => {
    const quote = 'reais. Segundo o ministro, “A medida vale';
    expect(quoteProblems('A medida é nova.', quote, ARTICLE)).toEqual([]);
  });

  it('flags a quote that is not in the article', () => {
    expect(quoteProblems('O governo caiu.', 'o governo caiu ontem', ARTICLE)).toEqual([
      "The quote isn't in the article.",
    ]);
  });

  it('flags a number that is not in the article', () => {
    expect(
      quoteProblems(
        'O aumento vale para 5 milhões de famílias.',
        'a medida vale para 3 milhões de famílias',
        ARTICLE,
      ),
    ).toEqual(["5 milhões isn't in the article."]);
  });

  it('reads numbers in words and allows rounding', () => {
    const quote = 'mais de 1.720 palestinos morreram';
    const article = `Desde a trégua, ${quote} em Gaza.`;
    expect(quoteProblems('Mais de mil e quinhentos morreram.', quote, article)).toEqual([]);
    expect(quoteProblems('Mais de dezessete mil morreram.', quote, article)).toEqual([
      "dezessete mil (17000) isn't in the article.",
    ]);
  });

  it('reads big numbers, percentages and decimals', () => {
    const quote = 'cerca de 141.310 pessoas, alta de 9,3%, e 1,5 milhão de reais';
    const article = `Foram ${quote}.`;
    expect(
      quoteProblems(
        'Foram cento e quarenta mil pessoas, nove por cento a mais, e um milhão e meio de reais.',
        quote,
        article,
      ),
    ).toEqual([]);
  });

  it('reads decimals said with "vírgula"', () => {
    const quote = 'a inflação ficou em 0,36% e chegou a 4,82% em 12 meses';
    expect(
      quoteProblems(
        'A inflação ficou em zero vírgula trinta e seis por cento e chegou a quatro vírgula oitenta e dois por cento em doze meses.',
        quote,
        quote,
      ),
    ).toEqual([]);
  });

  it('reads "e" between two numbers as two numbers', () => {
    const quote = 'R$ 76,2 bilhões no acumulado entre 2027 e 2030';
    expect(
      quoteProblems(
        'Mais de setenta bilhões entre dois mil e vinte e sete e dois mil e trinta.',
        quote,
        quote,
      ),
    ).toEqual([]);
  });

  it('does not count "um" and "uma" as numbers on their own', () => {
    expect(quoteProblems('Uma pessoa morreu.', 'a medida vale', ARTICLE)).toEqual([]);
  });

  it('needs the exact year', () => {
    const quote = 'as queimadas subiram em 2026';
    expect(quoteProblems('Subiram em 2025.', quote, quote)).toEqual(["2025 isn't in the article."]);
  });

  it('finds a number in another line of the article', () => {
    const quote = 'o envio de 45 profissionais';
    const article = `O ministério anunciou ${quote}.\nTambém prometeu o envio de 130 mil máscaras.`;
    expect(quoteProblems('Mandou mais de cem mil máscaras.', quote, article)).toEqual([]);
  });

  it('finds a year anywhere in the article', () => {
    const quote = 'um aumento de 9%';
    const article = 'Queimadas sobem 9% em 2026\nO Inpe registrou um aumento de 9%.';
    expect(quoteProblems('Subiram nove por cento em 2026.', quote, article)).toEqual([]);
  });

  it('flags an empty quote', () => {
    expect(quoteProblems('O governo anunciou.', '  ', ARTICLE)).toEqual(['No quote given.']);
  });
});
