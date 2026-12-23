import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { renderRoute } from '@/test/render';

const session = {
  user: {
    id: 'user-1',
    name: '',
    email: 'admin@example.com',
    emailVerified: true,
    image: null,
    createdAt: '2026-11-21T09:00:00.000Z',
    updatedAt: '2026-11-21T09:00:00.000Z',
  },
  session: {
    id: 'session-1',
    userId: 'user-1',
    token: 'test-token',
    expiresAt: '2026-11-28T09:00:00.000Z',
    createdAt: '2026-11-21T09:00:00.000Z',
    updatedAt: '2026-11-21T09:00:00.000Z',
    ipAddress: null,
    userAgent: null,
  },
};

// Answers like the API would, by path. Signed out until the code has been accepted.
function stubApi({ isAdmin = true }: { isAdmin?: boolean } = {}) {
  let signedIn = false;

  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/api/auth/email-otp/send-verification-otp')) {
        return Response.json({ success: true });
      }
      if (url.includes('/api/auth/sign-in/email-otp')) {
        signedIn = true;
        return Response.json({ token: 'test-token', user: session.user });
      }
      if (url.includes('/api/auth/get-session')) {
        return Response.json(signedIn ? session : null);
      }
      if (url.includes('/api/auth/sign-out')) {
        signedIn = false;
        return Response.json({ success: true });
      }
      if (url.includes('/api/admin/me')) {
        return isAdmin
          ? new Response(null, { status: 204 })
          : Response.json({ message: 'Forbidden' }, { status: 403 });
      }
      if (url.includes('/api/admin/episodes')) {
        return Response.json([]);
      }
      throw new Error(`Unexpected request to ${url}`);
    }),
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('/login', () => {
  it('sends a signed-out visitor to the login page, remembering where they were going', async () => {
    stubApi();

    const { history } = renderRoute('/episodes/new', { signedIn: false });

    expect(await screen.findByRole('heading', { name: 'Log in' })).toBeInTheDocument();
    expect(history.location.pathname).toBe('/login');
    expect(history.location.search).toContain('redirect=%2Fepisodes%2Fnew');
  });

  it('signs in with the emailed code and goes back to that page', async () => {
    stubApi();
    const user = userEvent.setup();

    const { history } = renderRoute('/episodes', { signedIn: false });

    await user.type(await screen.findByLabelText('Email'), 'admin@example.com');
    await user.click(screen.getByRole('button', { name: 'Send code' }));
    await user.type(await screen.findByLabelText('Code'), '123456');
    await user.click(screen.getByRole('button', { name: 'Log in' }));

    await waitFor(() => expect(history.location.pathname).toBe('/episodes'));
    expect(await screen.findByText('No episodes yet')).toBeInTheDocument();
  });

  it('keeps a learner on the login page and signs them back out', async () => {
    stubApi({ isAdmin: false });
    const user = userEvent.setup();

    const { history } = renderRoute('/episodes', { signedIn: false });

    await user.type(await screen.findByLabelText('Email'), 'learner@example.com');
    await user.click(screen.getByRole('button', { name: 'Send code' }));
    await user.type(await screen.findByLabelText('Code'), '123456');
    await user.click(screen.getByRole('button', { name: 'Log in' }));

    expect(await screen.findByText("That email isn't an admin.")).toBeInTheDocument();
    expect(history.location.pathname).toBe('/login');
    const urls = vi.mocked(fetch).mock.calls.map(([input]) => String(input));
    expect(urls.some((url) => url.includes('/api/auth/sign-out'))).toBe(true);
  });
});
