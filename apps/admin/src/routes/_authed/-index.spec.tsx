import { waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { renderRoute } from '@/test/render';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('/', () => {
  it('redirects to the episodes list', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json([])));

    const { history } = renderRoute('/');

    await waitFor(() => expect(history.location.pathname).toBe('/episodes'));
  });
});
