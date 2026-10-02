import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createMemoryHistory, RouterProvider } from '@tanstack/react-router';
import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { EpisodeListItem } from '../api/episodes';
import { createAppRouter } from '../router';

function renderHome() {
  // A fresh client per test so no cached data leaks between them; no retries
  // so an error shows at once.
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const history = createMemoryHistory({ initialEntries: ['/'] });

  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={createAppRouter(queryClient, history)} />
    </QueryClientProvider>,
  );
}

function stubFetch(response: Response) {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response));
}

const episode: EpisodeListItem = {
  id: 1,
  date: '2026-10-01',
  title: 'Chuva forte em São Paulo',
  slug: 'chuva-forte-em-sao-paulo',
  status: 'draft',
  renderStatus: 'pending',
  youtubeUrl: null,
  hasAudio: false,
  createdAt: '2026-10-01T09:00:00.000Z',
  updatedAt: '2026-10-01T09:00:00.000Z',
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('/', () => {
  it('lists episodes', async () => {
    stubFetch(Response.json([episode]));

    renderHome();

    expect(await screen.findByText('Chuva forte em São Paulo')).toBeInTheDocument();
    expect(screen.getByText('2026-10-01')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Episodes' })).toBeInTheDocument();
  });

  it('says so when there are no episodes', async () => {
    stubFetch(Response.json([]));

    renderHome();

    expect(await screen.findByText('No episodes yet.')).toBeInTheDocument();
  });

  it('shows an error when the API fails', async () => {
    stubFetch(new Response(null, { status: 500 }));

    renderHome();

    expect(await screen.findByText('Could not load episodes.')).toBeInTheDocument();
  });
});
