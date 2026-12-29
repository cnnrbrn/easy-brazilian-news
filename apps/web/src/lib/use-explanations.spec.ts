import { act, renderHook } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';

import { explainWord, type ExplainWordResult } from './explain-word';
import { useExplanations } from './use-explanations';

vi.mock('./explain-word', () => ({ explainWord: vi.fn() }));

beforeEach(() => {
  vi.mocked(explainWord).mockReset();
});

async function explanationAfter(milliseconds: number, text: string): Promise<ExplainWordResult> {
  await new Promise((resolve) => setTimeout(resolve, milliseconds));
  return { status: 'loaded', text };
}

it('does not ask again for an explanation that has loaded', async () => {
  vi.mocked(explainWord).mockResolvedValue({ status: 'loaded', text: 'A bank.' });
  const { result } = renderHook(() => useExplanations('banks'));

  await act(() => result.current.loadExplanation(1));
  await act(() => result.current.loadExplanation(1));

  expect(explainWord).toHaveBeenCalledTimes(1);
});

it('keeps each explanation under its own word when the first one arrives last', async () => {
  vi.mocked(explainWord)
    .mockReturnValueOnce(explanationAfter(20, 'First.'))
    .mockReturnValueOnce(explanationAfter(0, 'Second.'));
  const { result } = renderHook(() => useExplanations('banks'));

  await act(async () => {
    await Promise.all([result.current.loadExplanation(1), result.current.loadExplanation(2)]);
  });

  expect(result.current.explanations.get(1)).toEqual({ status: 'loaded', text: 'First.' });
  expect(result.current.explanations.get(2)).toEqual({ status: 'loaded', text: 'Second.' });
});
