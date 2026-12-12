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
  youtubeTitle: null,
  youtubeDescription: null,
  audioDurationSecs: 1.5,
  words: [
    { text: 'Choveu', start: 0, end: 0.5 },
    { text: 'muito', start: 0.5, end: 1 },
    { text: 'hoje.', start: 1, end: 1.5, lineBreak: true },
  ],
  renderedAt: null,
  hasThumbnail: false,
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

// 10 words of 30 characters, so one block is too long but two blocks of 5 are not.
const longEpisode: EpisodeDetail = {
  ...episode,
  words: Array.from({ length: 10 }, (_, index) => ({
    text: `word${index}`.padEnd(30, 'x'),
    start: index,
    end: index + 1,
  })),
};

// GET answers `loadedEpisode`; PUT answers `savedEpisode`, or an error when `saveStatus` is not 200.
function stubFetch({ saveStatus = 200, loadedEpisode = episode } = {}) {
  const fetchMock = vi.fn((_url: string, init?: RequestInit) => {
    if (init?.method !== 'PUT') return Promise.resolve(Response.json(loadedEpisode));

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

  it('turns Save on only while the breaks differ from the saved ones', async () => {
    stubFetch();
    renderRoute('/episodes/1/line-breaks');
    const user = userEvent.setup();

    const word = await screen.findByRole('button', { name: 'muito' });
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();

    await user.click(word);
    expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled();

    // Toggling back to the saved state turns it off, which a stored flag would not.
    await user.click(word);
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
  });

  it('warns about a long screen until a line break splits it', async () => {
    stubFetch({ loadedEpisode: longEpisode });
    renderRoute('/episodes/1/line-breaks');
    const user = userEvent.setup();

    expect(await screen.findByRole('status')).toHaveTextContent('Screens too long: 1');

    await user.click(screen.getByRole('button', { name: /^word4/ }));
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('saves the line breaks', async () => {
    const fetchMock = stubFetch();
    renderRoute('/episodes/1/line-breaks');
    const user = userEvent.setup();

    await user.click(await screen.findByRole('button', { name: 'muito' }));
    await user.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
    });
    expect(screen.getByRole('button', { name: 'muito' })).toHaveAttribute('aria-pressed', 'true');
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/admin/episodes/1/line-breaks',
      expect.objectContaining({ method: 'PUT', body: JSON.stringify({ lineBreaks: [2, 1] }) }),
    );
  });

  it('stays on the page when going back with unsaved changes', async () => {
    stubFetch();
    const { history } = renderRoute('/episodes/1/line-breaks');
    const user = userEvent.setup();

    await user.click(await screen.findByRole('button', { name: 'muito' }));
    await user.click(screen.getByRole('link', { name: 'Back to episode' }));

    expect(await screen.findByText('Save or undo your changes first.')).toBeInTheDocument();
    expect(history.location.pathname).toBe('/episodes/1/line-breaks');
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
