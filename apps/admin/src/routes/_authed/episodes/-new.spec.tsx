import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { renderRoute } from '@/test/render';

// The page sends only the POST, so every request gets `onCreate`.
function stubFetch(onCreate: () => Promise<Response>) {
  vi.stubGlobal('fetch', vi.fn(onCreate));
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
  it('shows the API message when the episode already exists', async () => {
    stubFetch(async () =>
      Response.json(
        { message: 'An episode with that date or slug already exists', statusCode: 409 },
        { status: 409 },
      ),
    );
    renderRoute('/episodes/new');

    await fillAndSubmit();

    expect(
      await screen.findByText('An episode with that date or slug already exists'),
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
