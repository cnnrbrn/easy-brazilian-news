import type { EpisodeDetail } from '@ebn/contracts';
import { screen, within } from '@testing-library/react';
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
  summary: '<p>Heavy <strong>rain</strong> in São Paulo.</p>',
  metaDescription: 'Rain in São Paulo.',
  youtubeTitle: null,
  youtubeDescription: null,
  audioDurationSecs: null,
  words: null,
  renderedAt: null,
  hasThumbnail: false,
};

// Episode 1 loads as `current`; PATCH succeeds and echoes the change; POST audio answers `audioStatus`;
// DELETE answers `deleteStatus`; the list loads after the redirect, without the episode once it's deleted.
function stubFetch(current: EpisodeDetail, { deleteStatus = 204, audioStatus = 201 } = {}) {
  let deleted = false;

  const fetchMock = vi.fn((url: string, init?: RequestInit) => {
    // Answers with the episode as it would be after the change.
    if (init?.method === 'PATCH') {
      return Promise.resolve(Response.json({ ...current, ...JSON.parse(String(init.body)) }));
    }
    if (init?.method === 'POST' && url === '/api/admin/episodes/1/audio') {
      if (audioStatus !== 201) {
        return Promise.resolve(
          Response.json({ message: 'ElevenLabs request failed' }, { status: audioStatus }),
        );
      }
      return Promise.resolve(Response.json({ ...current, hasAudio: true }, { status: 201 }));
    }
    if (init?.method === 'DELETE') {
      if (deleteStatus !== 204) {
        return Promise.resolve(
          Response.json({ message: 'Internal server error' }, { status: deleteStatus }),
        );
      }
      deleted = true;
      return Promise.resolve(new Response(null, { status: 204 }));
    }
    if (url === '/api/admin/copy-providers') {
      return Promise.resolve(Response.json({ providers: ['claude'] }));
    }
    if (init?.method === 'POST' && url === '/api/admin/copy') {
      return Promise.resolve(Response.json({ text: 'Storms flood the south.' }));
    }
    if (init?.method === 'POST' && url === '/api/admin/episodes/1/youtube-copy') {
      return Promise.resolve(
        Response.json({
          youtubeTitle: 'Slow Portuguese News: Heavy Rain',
          youtubeDescription: '0:00 Intro',
        }),
      );
    }
    if (url === '/api/admin/episodes/1') return Promise.resolve(Response.json(current));
    if (url === '/api/admin/episodes') {
      return Promise.resolve(Response.json(deleted ? [] : [current]));
    }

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
    expect(screen.getByRole('textbox', { name: 'Summary' })).toHaveTextContent(
      'Heavy rain in São Paulo.',
    );
    expect(screen.getByLabelText('Meta description')).toHaveValue('Rain in São Paulo.');
  });

  it('names the episode in the breadcrumbs', async () => {
    stubFetch(episode);
    renderRoute('/episodes/1');

    const breadcrumb = await screen.findByRole('navigation', { name: 'breadcrumb' });
    expect(await within(breadcrumb).findByText('Chuva forte em São Paulo')).toHaveAttribute(
      'aria-current',
      'page',
    );
  });

  it('saves changes and stays on the episode', async () => {
    const fetchMock = stubFetch(episode);
    const { history } = renderRoute('/episodes/1');
    const user = userEvent.setup();

    const title = await screen.findByLabelText('Title');
    await user.clear(title);
    await user.type(title, 'Chuva forte no Rio');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByText('Saved')).toBeInTheDocument();
    expect(history.location.pathname).toBe('/episodes/1');
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/admin/episodes/1',
      expect.objectContaining({
        method: 'PATCH',
        body: JSON.stringify({
          date: '2026-10-02',
          title: 'Chuva forte no Rio',
          // Editing the title leaves the slug alone.
          slug: 'chuva-forte-em-sao-paulo',
          script: 'Choveu muito em São Paulo hoje.',
          summary: '<p>Heavy <strong>rain</strong> in São Paulo.</p>',
          metaDescription: 'Rain in São Paulo.',
          youtubeTitle: '',
          youtubeDescription: '',
        }),
      }),
    );
  });

  it('writes the summary from the unsaved script after asking to replace it, and saves it', async () => {
    const fetchMock = stubFetch(episode);
    renderRoute('/episodes/1');
    const user = userEvent.setup();

    const generate = await screen.findByRole('button', { name: 'Generate Summary' });
    await user.type(screen.getByLabelText('Script'), ' Ventou.');
    await user.click(generate);
    const dialog = await screen.findByRole('alertdialog', { name: 'Replace the summary?' });
    await user.click(within(dialog).getByRole('button', { name: 'Replace' }));
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/admin/copy',
      expect.objectContaining({
        body: JSON.stringify({
          field: 'summary',
          provider: 'claude',
          script: 'Choveu muito em São Paulo hoje. Ventou.',
        }),
      }),
    );

    await vi.waitFor(() =>
      expect(screen.getByRole('textbox', { name: 'Summary' })).toHaveTextContent(
        'Storms flood the south.',
      ),
    );
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    await screen.findByText('Saved');
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/admin/episodes/1',
      expect.objectContaining({
        body: expect.stringContaining('"summary":"<p>Storms flood the south.</p>"'),
      }),
    );
  });

  it('keeps the meta description, and asks no LLM, when the admin says no', async () => {
    const fetchMock = stubFetch(episode);
    renderRoute('/episodes/1');
    const user = userEvent.setup();

    await user.click(await screen.findByRole('button', { name: 'Generate Meta description' }));
    const dialog = await screen.findByRole('alertdialog', {
      name: 'Replace the meta description?',
    });
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));

    expect(screen.getByLabelText('Meta description')).toHaveValue('Rain in São Paulo.');
    expect(fetchMock).not.toHaveBeenCalledWith('/api/admin/copy', expect.anything());
  });

  it('writes the YouTube fields with the chosen title start, and swaps it when changed', async () => {
    const fetchMock = stubFetch(episode);
    renderRoute('/episodes/1');
    const user = userEvent.setup();

    await user.selectOptions(await screen.findByLabelText('Title start'), 'Slow Portuguese News');
    await user.click(
      await screen.findByRole('button', { name: 'Generate YouTube title and description' }),
    );

    await vi.waitFor(() =>
      expect(screen.getByLabelText('YouTube title')).toHaveValue(
        'Slow Portuguese News: Heavy Rain',
      ),
    );
    expect(screen.getByLabelText('YouTube description')).toHaveValue('0:00 Intro');
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/admin/episodes/1/youtube-copy',
      expect.objectContaining({
        body: JSON.stringify({
          provider: 'claude',
          prefix: 'Slow Portuguese News',
          slug: 'chuva-forte-em-sao-paulo',
        }),
      }),
    );

    await user.selectOptions(screen.getByLabelText('Title start'), 'Portuguese Listening Practice');
    expect(screen.getByLabelText('YouTube title')).toHaveValue(
      'Portuguese Listening Practice: Heavy Rain',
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

  describe('generating audio', () => {
    it('generates audio and locks the script', async () => {
      const fetchMock = stubFetch(episode);
      renderRoute('/episodes/1');
      const user = userEvent.setup();

      await user.click(await screen.findByRole('button', { name: 'Generate audio' }));

      expect(await screen.findByText('Audio generated.')).toBeInTheDocument();
      expect(screen.getByLabelText('Script')).toHaveAttribute('readonly');
      expect(screen.queryByRole('button', { name: 'Generate audio' })).not.toBeInTheDocument();
      expect(fetchMock).toHaveBeenCalledWith('/api/admin/episodes/1/audio', { method: 'POST' });
    });

    it('shows the error when generating fails', async () => {
      stubFetch(episode, { audioStatus: 502 });
      renderRoute('/episodes/1');
      const user = userEvent.setup();

      await user.click(await screen.findByRole('button', { name: 'Generate audio' }));

      expect(await screen.findByRole('alert')).toHaveTextContent('ElevenLabs request failed');
      expect(screen.getByLabelText('Script')).not.toHaveAttribute('readonly');
    });
  });

  it('says so when the episode does not exist', async () => {
    stubFetch(episode);
    renderRoute('/episodes/999');

    expect(await screen.findByText('Episode not found.')).toBeInTheDocument();
  });

  describe('deleting', () => {
    async function openDeleteDialog() {
      const user = userEvent.setup();
      await user.click(await screen.findByRole('button', { name: 'Delete episode' }));

      return { user, dialog: await screen.findByRole('alertdialog') };
    }

    it('deletes the episode and returns to the list', async () => {
      const fetchMock = stubFetch(episode);
      const { history } = renderRoute('/episodes/1');

      const { user, dialog } = await openDeleteDialog();
      await user.click(within(dialog).getByRole('button', { name: 'Delete' }));

      expect(await screen.findByText('No episodes yet')).toBeInTheDocument();
      expect(history.location.pathname).toBe('/episodes');
      expect(fetchMock).toHaveBeenCalledWith('/api/admin/episodes/1', { method: 'DELETE' });
    });

    it('does nothing when cancelled', async () => {
      const fetchMock = stubFetch(episode);
      const { history } = renderRoute('/episodes/1');

      const { user, dialog } = await openDeleteDialog();
      await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));

      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
      expect(history.location.pathname).toBe('/episodes/1');
      expect(fetchMock).not.toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({ method: 'DELETE' }),
      );
    });

    it('says so when the delete fails', async () => {
      stubFetch(episode, { deleteStatus: 500 });
      const { history } = renderRoute('/episodes/1');

      const { user, dialog } = await openDeleteDialog();
      await user.click(within(dialog).getByRole('button', { name: 'Delete' }));

      expect(await screen.findByText('Could not delete the episode.')).toBeInTheDocument();
      expect(history.location.pathname).toBe('/episodes/1');
    });
  });

  it('publishes with the YouTube link', async () => {
    const fetchMock = stubFetch(episode);
    const user = userEvent.setup();
    renderRoute('/episodes/1');

    await user.type(
      await screen.findByLabelText('YouTube URL'),
      'https://www.youtube.com/watch?v=abc123',
    );
    await user.click(screen.getByRole('button', { name: 'Publish' }));

    expect(await screen.findByText('Published: the episode is on the site.')).toBeInTheDocument();
    const patch = fetchMock.mock.calls.find(([, init]) => init?.method === 'PATCH');
    expect(JSON.parse(String(patch?.[1]?.body))).toEqual({
      status: 'published',
      youtubeUrl: 'https://www.youtube.com/watch?v=abc123',
    });
  });
});
