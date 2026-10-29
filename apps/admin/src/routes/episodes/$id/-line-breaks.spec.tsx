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

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('/episodes/$id/line-breaks', () => {

  it('starts with the saved line breaks pressed', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(Response.json(episode))),
    );
    renderRoute('/episodes/1/line-breaks');

    expect(await screen.findByRole('button', { name: 'hoje.' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByRole('button', { name: 'Choveu' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('toggles a line break when a word is clicked', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(Response.json(episode))),
    );
    renderRoute('/episodes/1/line-breaks');
    const user = userEvent.setup();

    const word = await screen.findByRole('button', { name: 'muito' });
    expect(word).toHaveAttribute('aria-pressed', 'false');

    await user.click(word);
    expect(word).toHaveAttribute('aria-pressed', 'true');

    await user.click(word);
    expect(word).toHaveAttribute('aria-pressed', 'false');
  });
});
