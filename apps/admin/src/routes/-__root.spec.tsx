import { screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { renderRoute } from '@/test/render';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('app shell', () => {
  it('marks Episodes as the current page in the sidebar', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json([])));

    renderRoute('/episodes/new');

    expect(await screen.findByRole('link', { name: 'Episodes' })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });
});
