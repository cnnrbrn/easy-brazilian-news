import { afterEach, describe, expect, it, vi } from 'vitest';

import { ResendEmailSender } from './resend-email-sender';

function mockFetch(response: Response) {
  return vi.spyOn(globalThis, 'fetch').mockResolvedValue(response);
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('ResendEmailSender', () => {
  const sender = new ResendEmailSender('re_test', 'EBN <login@example.com>');

  it('sends the code to the address, from the configured sender', async () => {
    const fetchSpy = mockFetch(Response.json({ id: 'email-1' }));

    await sender.sendSignInCode('ana@example.com', '123456');

    const [url, init] = fetchSpy.mock.calls[0]!;
    expect(url).toBe('https://api.resend.com/emails');
    expect(init?.headers).toMatchObject({ Authorization: 'Bearer re_test' });
    const body = JSON.parse(init?.body as string);
    expect(body).toMatchObject({ from: 'EBN <login@example.com>', to: 'ana@example.com' });
    expect(body.text).toContain('123456');
  });

  it('sends feedback to the inbox, with Reply going to the visitor', async () => {
    const fetchSpy = mockFetch(Response.json({ id: 'email-2' }));

    await sender.sendFeedback('hello@example.com', {
      message: 'Love it',
      email: 'ana@example.com',
      page: '/episodes/chuva',
    });

    const body = JSON.parse(fetchSpy.mock.calls[0]![1]?.body as string);
    expect(body).toMatchObject({ to: 'hello@example.com', reply_to: 'ana@example.com' });
    expect(body.text).toContain('Love it');
    expect(body.text).toContain('/episodes/chuva');
  });

  it('sends feedback without a reply address when the visitor gave none', async () => {
    const fetchSpy = mockFetch(Response.json({ id: 'email-3' }));

    await sender.sendFeedback('hello@example.com', { message: 'Love it', email: '' });

    const body = JSON.parse(fetchSpy.mock.calls[0]![1]?.body as string);
    expect(body).not.toHaveProperty('reply_to');
  });

  it('throws with the status when Resend rejects the request', async () => {
    mockFetch(new Response('domain not verified', { status: 403 }));

    await expect(sender.sendSignInCode('ana@example.com', '123456')).rejects.toThrow(/403/);
  });
});
