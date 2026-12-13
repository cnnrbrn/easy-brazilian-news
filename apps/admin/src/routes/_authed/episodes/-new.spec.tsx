import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { EpisodeDetail } from '@ebn/contracts';
import { renderRoute } from '@/test/render';

const created: EpisodeDetail = {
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
  youtubeTitle: null,
  youtubeDescription: null,
  audioDurationSecs: null,
  words: null,
  renderedAt: null,
  hasThumbnail: false,
};

// POST gets `onCreate`; the rest is the edit page and the list loading after the redirect.
function stubFetch(onCreate: () => Promise<Response>) {
  const fetchMock = vi.fn((url: string, init?: RequestInit) => {
    if (init?.method === 'POST') return onCreate();
    if (url === '/api/admin/copy-providers') {
      return Promise.resolve(Response.json({ providers: [] }));
    }
    return Promise.resolve(Response.json([created]));
  });
  vi.stubGlobal('fetch', fetchMock);

  return fetchMock;
}

async function fillAndSubmit() {
  const user = userEvent.setup();

  await user.type(await screen.findByLabelText('Date'), '2026-10-02');
  await user.type(screen.getByLabelText('Title'), 'Chuva forte em São Paulo');
  await user.type(screen.getByLabelText('Script'), 'Choveu muito em São Paulo hoje.');
  await user.click(screen.getByRole('button', { name: 'Create episode' }));
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('/episodes/new', () => {
  it('creates the episode and opens its edit page', async () => {
    const fetchMock = stubFetch(async () => Response.json(created, { status: 201 }));
    const { history } = renderRoute('/episodes/new');

    await fillAndSubmit();

    expect(await screen.findByRole('heading', { name: 'Edit episode' })).toBeInTheDocument();
    expect(history.location.pathname).toBe('/episodes/1');
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/admin/episodes',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          date: '2026-10-02',
          title: 'Chuva forte em São Paulo',
          script: 'Choveu muito em São Paulo hoje.',
        }),
      }),
    );
  });

  it('shows the API message when the episode already exists', async () => {
    stubFetch(async () =>
      Response.json(
        { message: 'An episode with that date or title already exists', statusCode: 409 },
        { status: 409 },
      ),
    );
    renderRoute('/episodes/new');

    await fillAndSubmit();

    expect(
      await screen.findByText('An episode with that date or title already exists'),
    ).toBeInTheDocument();
  });

  it('shows field errors under their inputs', async () => {
    stubFetch(async () =>
      Response.json(
        {
          message: 'Validation failed',
          errors: [{ field: 'title', message: 'String must contain at least 1 character(s)' }],
        },
        { status: 400 },
      ),
    );
    renderRoute('/episodes/new');

    await fillAndSubmit();

    expect(
      await screen.findByText('String must contain at least 1 character(s)'),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Title')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByLabelText('Script')).not.toHaveAttribute('aria-invalid');
  });

  it('says so when the API cannot be reached', async () => {
    stubFetch(() => Promise.reject(new TypeError('Failed to fetch')));
    renderRoute('/episodes/new');

    await fillAndSubmit();

    expect(await screen.findByText('Could not reach the server.')).toBeInTheDocument();
  });
});
