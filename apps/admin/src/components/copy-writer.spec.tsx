import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { copyProvidersQueryOptions, writeCopy } from '@/api/copy';

import { CopyWriter } from './copy-writer';

function renderWriter(providers: string[], writeResponse?: Response) {
  const fetchMock = vi.fn((url: string) => {
    if (url === '/api/admin/copy-providers') return Promise.resolve(Response.json({ providers }));
    return Promise.resolve(writeResponse ?? Response.json({ text: 'Heavy rain.' }));
  });
  vi.stubGlobal('fetch', fetchMock);

  const onWritten = vi.fn();
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const { container } = render(
    <QueryClientProvider client={queryClient}>
      <CopyWriter
        write={(provider) => writeCopy({ field: 'summary', provider, script: 'Choveu muito.' })}
        label="Summary"
        hasText={() => false}
        onWritten={onWritten}
      />
    </QueryClientProvider>,
  );

  return { fetchMock, onWritten, container, queryClient };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('CopyWriter', () => {
  it('shows nothing when no LLM has a key', async () => {
    const { container, queryClient } = renderWriter([]);

    // Waits for the answer, so this doesn't pass just because nothing has loaded yet.
    await vi.waitFor(() =>
      expect(queryClient.getQueryState(copyProvidersQueryOptions.queryKey)?.status).toBe('success'),
    );
    expect(container).toBeEmptyDOMElement();
  });

  it('writes with the chosen LLM and hands the text back', async () => {
    const { fetchMock, onWritten } = renderWriter(['claude', 'deepseek']);
    const user = userEvent.setup();

    await user.selectOptions(await screen.findByLabelText('LLM for Summary'), 'DeepSeek');
    await user.click(screen.getByRole('button', { name: 'Generate Summary' }));

    await vi.waitFor(() => expect(onWritten).toHaveBeenCalledWith({ text: 'Heavy rain.' }));
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/admin/copy',
      expect.objectContaining({
        body: JSON.stringify({ field: 'summary', provider: 'deepseek', script: 'Choveu muito.' }),
      }),
    );
  });

  it("shows the API's message when writing fails", async () => {
    renderWriter(
      ['claude'],
      Response.json(
        { message: "Claude couldn't write it. Try again, or pick another." },
        { status: 502 },
      ),
    );
    const user = userEvent.setup();

    await user.click(await screen.findByRole('button', { name: 'Generate Summary' }));

    expect(await screen.findByRole('alert')).toHaveTextContent("Claude couldn't write it");
  });

  it('names the field when the API rejects one', async () => {
    renderWriter(
      ['claude'],
      Response.json(
        {
          message: 'Validation failed',
          errors: [{ field: 'slug', message: 'add a slug first' }],
        },
        { status: 400 },
      ),
    );
    const user = userEvent.setup();

    await user.click(await screen.findByRole('button', { name: 'Generate Summary' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('slug: add a slug first');
  });
});
