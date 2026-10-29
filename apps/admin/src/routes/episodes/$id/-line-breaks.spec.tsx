import type { EpisodeDetail } from '@ebn/contracts';
import { screen, waitFor } from '@testing-library/react';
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
  hasAudio: true,
  createdAt: '2026-10-02T09:00:00.000Z',
  updatedAt: '2026-10-02T09:00:00.000Z',
  script: 'Choveu muito hoje.',
  summary: null,
  metaDescription: null,
  audioDurationSecs: 1.5,
  words: [
    { text: 'Choveu', start: 0, end: 0.5 },
    { text: 'muito', start: 0.5, end: 1 },
    { text: 'hoje.', start: 1, end: 1.5, lineBreak: true },
  ],
  renderedAt: null,
};

// What the server returns after saving a break on "muito".
const savedEpisode: EpisodeDetail = {
  ...episode,
  words: [
    { text: 'Choveu', start: 0, end: 0.5 },
    { text: 'muito', start: 0.5, end: 1, lineBreak: true },
    { text: 'hoje.', start: 1, end: 1.5, lineBreak: true },
  ],
};

// GET answers `episode`; PUT answers `savedEpisode`, or an error when `saveStatus` is not 200.
function stubFetch({ saveStatus = 200 } = {}) {
  const fetchMock = vi.fn((_url: string, init?: RequestInit) => {
    if (init?.method !== 'PUT') return Promise.resolve(Response.json(episode));

    if (saveStatus !== 200) {
      return Promise.resolve(
        Response.json({ message: 'Internal server error' }, { status: saveStatus }),
      );
    }
    return Promise.resolve(Response.json(savedEpisode));
  });
  vi.stubGlobal('fetch', fetchMock);

  return fetchMock;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('/episodes/$id/line-breaks', () => {
  it('starts with the saved line breaks pressed', async () => {
    stubFetch();
    renderRoute('/episodes/1/line-breaks');

    expect(await screen.findByRole('button', { name: 'hoje.' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByRole('button', { name: 'Choveu' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('toggles a line break when a word is clicked', async () => {
    stubFetch();
    renderRoute('/episodes/1/line-breaks');
    const user = userEvent.setup();

    const word = await screen.findByRole('button', { name: 'muito' });
    expect(word).toHaveAttribute('aria-pressed', 'false');

    await user.click(word);
    expect(word).toHaveAttribute('aria-pressed', 'true');

    await user.click(word);
    expect(word).toHaveAttribute('aria-pressed', 'false');
  });

  it('shows the Save button only while the breaks differ from the saved ones', async () => {
    stubFetch();
    renderRoute('/episodes/1/line-breaks');
    const user = userEvent.setup();

    const word = await screen.findByRole('button', { name: 'muito' });
    expect(screen.queryByRole('button', { name: 'Save' })).not.toBeInTheDocument();

    await user.click(word);
    expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument();

    // Toggling back to the saved state hides it, which a stored flag would not.
    await user.click(word);
    expect(screen.queryByRole('button', { name: 'Save' })).not.toBeInTheDocument();
  });

  it('saves the line breaks', async () => {
    const fetchMock = stubFetch();
    renderRoute('/episodes/1/line-breaks');
    const user = userEvent.setup();

    await user.click(await screen.findByRole('button', { name: 'muito' }));
    await user.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => {
      expect(screen.queryByRole('button', { name: 'Save' })).not.toBeInTheDocument();
    });
    expect(screen.getByRole('button', { name: 'muito' })).toHaveAttribute('aria-pressed', 'true');
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/admin/episodes/1/line-breaks',
      expect.objectContaining({ method: 'PUT', body: JSON.stringify({ lineBreaks: [2, 1] }) }),
    );
  });

  it('shows the error when saving fails', async () => {
    stubFetch({ saveStatus: 500 });
    renderRoute('/episodes/1/line-breaks');
    const user = userEvent.setup();

    await user.click(await screen.findByRole('button', { name: 'muito' }));
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Internal server error');
    expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument();
  });
});
