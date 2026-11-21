import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { renderRoute } from '@/test/render';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('session', () => {
  it('logs out to the login page', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/api/auth/sign-out')) return Response.json({ success: true });
      if (url.includes('/api/admin/episodes')) return Response.json([]);
      throw new Error(`Unexpected request to ${url}`);
    });
    vi.stubGlobal('fetch', fetchMock);
    const user = userEvent.setup();

    const { history } = renderRoute('/episodes');
    await user.click(await screen.findByRole('button', { name: 'Log out' }));

    await waitFor(() => expect(history.location.pathname).toBe('/login'));
    const urls = fetchMock.mock.calls.map(([input]) => String(input));
    expect(urls.some((url) => url.includes('/api/auth/sign-out'))).toBe(true);
  });

  it('sends you to the login page when the API says the session has expired', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Response.json({ message: 'Unauthorized' }, { status: 401 })),
    );

    const { history } = renderRoute('/episodes');

    await waitFor(() => expect(history.location.pathname).toBe('/login'));
    expect(history.location.search).toContain('redirect=%2Fepisodes');
  });
});
