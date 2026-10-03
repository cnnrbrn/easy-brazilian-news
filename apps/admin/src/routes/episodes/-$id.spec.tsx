import type { EpisodeDetail } from '@ebn/contracts';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { renderRoute } from '@/test/render';

const episode: EpisodeDetail = {
  id: 1,
  date: '2026-10-02',
  title: 'Chuva forte em São Paulo',
  slug: 'chuva-forte-em-sao-paulo',
  status: 'draft',
  renderStatus: 'pending',
  youtubeUrl: null,
  hasAudio: false,
  createdAt: '2026-10-02T09:00:00.000Z',
  updatedAt: '2026-10-02T09:00:00.000Z',
  script: 'Choveu muito em São Paulo hoje.',
  summary: null,
  metaDescription: null,
  audioDurationSecs: null,
  words: null,
  renderedAt: null,
};

// Episode 1 loads as `current`; PATCH succeeds; the list loads after the redirect.
function stubFetch(current: EpisodeDetail) {
  const fetchMock = vi.fn((url: string, init?: RequestInit) => {
    if (init?.method === 'PATCH') return Promise.resolve(Response.json(current));
    if (url === '/api/admin/episodes/1') return Promise.resolve(Response.json(current));
    if (url === '/api/admin/episodes') return Promise.resolve(Response.json([current]));

    return Promise.resolve(
      Response.json({ message: 'Episode not found', statusCode: 404 }, { status: 404 }),
    );
  });
  vi.stubGlobal('fetch', fetchMock);

  return fetchMock;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('/episodes/$id', () => {
  it('fills the form with the episode', async () => {
    stubFetch(episode);
    renderRoute('/episodes/1');

    expect(await screen.findByLabelText('Title')).toHaveValue('Chuva forte em São Paulo');
    expect(screen.getByLabelText('Date')).toHaveValue('2026-10-02');
    expect(screen.getByLabelText('Script')).toHaveValue('Choveu muito em São Paulo hoje.');
  });

  it('saves changes and returns to the list', async () => {
    const fetchMock = stubFetch(episode);
    const { history } = renderRoute('/episodes/1');
    const user = userEvent.setup();

    const title = await screen.findByLabelText('Title');
    await user.clear(title);
    await user.type(title, 'Chuva forte no Rio');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByRole('heading', { name: 'Episodes' })).toBeInTheDocument();
    expect(history.location.pathname).toBe('/');
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/admin/episodes/1',
      expect.objectContaining({
        method: 'PATCH',
        body: JSON.stringify({
          date: '2026-10-02',
          title: 'Chuva forte no Rio',
          script: 'Choveu muito em São Paulo hoje.',
        }),
      }),
    );
  });

  it('locks the script once the episode has audio', async () => {
    stubFetch({ ...episode, hasAudio: true });
    renderRoute('/episodes/1');

    expect(await screen.findByLabelText('Script')).toHaveAttribute('readonly');
    expect(
      screen.getByText('Locked because audio has been generated from this script.'),
    ).toBeInTheDocument();
  });

  it('says so when the episode does not exist', async () => {
    stubFetch(episode);
    renderRoute('/episodes/999');

    expect(await screen.findByText('Episode not found.')).toBeInTheDocument();
  });
});
