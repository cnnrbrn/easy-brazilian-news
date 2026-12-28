import { expect, it } from 'vitest';

import { explanationPrompt } from './explanation-prompt';

it('marks only the clicked word when the sentence has it twice', () => {
  const { input } = explanationPrompt('O roteiro.', {
    word: 'falar',
    sentence: 'Para ela, falar de violência no Brasil é falar de racismo.',
    wordPosition: 8,
  });

  expect(input).toContain('Para ela, falar de violência no Brasil é [[falar]] de racismo.');
});
