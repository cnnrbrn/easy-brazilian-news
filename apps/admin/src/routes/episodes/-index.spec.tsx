import { screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { EpisodeListItem } from '@ebn/contracts';
import { renderRoute } from '@/test/render';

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

    renderRoute('/episodes');

    expect(await screen.findByText('Chuva forte em São Paulo')).toBeInTheDocument();
    expect(screen.getByText('Oct 1, 2026')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Episodes' })).toBeInTheDocument();
  });

  it('says so when there are no episodes', async () => {
    stubFetch(Response.json([]));

    renderRoute('/episodes');

    expect(await screen.findByText('No episodes yet')).toBeInTheDocument();
  });

  it('shows an error when the API fails', async () => {
    stubFetch(new Response(null, { status: 500 }));

    renderRoute('/episodes');

    expect(await screen.findByText('Could not load episodes.')).toBeInTheDocument();
  });
});
