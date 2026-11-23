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

  it('throws with the status when Resend rejects the request', async () => {
    mockFetch(new Response('domain not verified', { status: 403 }));

    await expect(sender.sendSignInCode('ana@example.com', '123456')).rejects.toThrow(/403/);
  });
});
