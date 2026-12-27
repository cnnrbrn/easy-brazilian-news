import { afterEach, describe, expect, it, vi } from 'vitest';

import { loadEnv } from '../config/env';
import { DeepLClient } from './deepl.client';

const env = loadEnv({
  DATABASE_URL: 'postgresql://ebn:ebn@localhost:5432/ebn',
  ELEVENLABS_API_KEY: 'test-key',
  ELEVENLABS_VOICE_ID: 'voice-1',
  RENDER_TOKEN: 'test-render-token-that-is-32-chars',
  BETTER_AUTH_SECRET: 'test-auth-secret-that-is-32-chars',
  BETTER_AUTH_URL: 'http://localhost:3000',
  DEEPL_API_KEY: 'test-key:fx',
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('DeepLClient', () => {
  it('sends the word with its sentence as context, to the free address for a free key', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(Response.json({ translations: [{ text: 'bank' }] }));

    const translation = await new DeepLClient(env).translateWord('banco', 'O banco fechou hoje.');

    expect(translation).toBe('bank');
    const [url, init] = fetchSpy.mock.calls[0]!;
    expect(url).toBe('https://api-free.deepl.com/v2/translate');
    expect(JSON.parse(init?.body as string)).toMatchObject({
      text: ['banco'],
      context: 'O banco fechou hoje.',
    });
  });
});
