import { act, renderHook } from '@testing-library/react';
import { expect, it, vi } from 'vitest';

import { translateWord } from './translate-word';
import { useGlosses } from './use-glosses';

vi.mock('./translate-word', () => ({ translateWord: vi.fn() }));

it('brings a removed gloss back without translating the word again', async () => {
  vi.mocked(translateWord).mockResolvedValue({ status: 'loaded', text: 'bank' });
  const { result } = renderHook(() => useGlosses('banks'));

  await act(() => result.current.showGloss(1));
  act(() => result.current.hideGloss(1));
  expect(result.current.glosses.get(1)?.isShown).toBe(false);

  await act(() => result.current.showGloss(1));
  expect(result.current.glosses.get(1)).toEqual({ status: 'loaded', text: 'bank', isShown: true });
  expect(translateWord).toHaveBeenCalledTimes(1);
});
