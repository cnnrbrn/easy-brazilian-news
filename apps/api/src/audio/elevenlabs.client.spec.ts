import { afterEach, describe, expect, it, vi } from 'vitest';

import { loadEnv } from '../config/env';
import { ElevenLabsClient } from './elevenlabs.client';

const env = loadEnv({
  DATABASE_URL: 'postgresql://ebn:ebn@localhost:5432/ebn',
  ELEVENLABS_API_KEY: 'test-key',
  ELEVENLABS_VOICE_ID: 'voice-1',
  RENDER_TOKEN: 'test-render-token-that-is-32-chars',
  BETTER_AUTH_SECRET: 'test-auth-secret-that-is-32-chars',
  BETTER_AUTH_URL: 'http://localhost:3000',
});

const alignment = {
  characters: ['O', 'i'],
  character_start_times_seconds: [0, 0.1],
  character_end_times_seconds: [0.1, 0.2],
};

function mockFetch(response: Response) {
  return vi.spyOn(globalThis, 'fetch').mockResolvedValue(response);
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('ElevenLabsClient', () => {
  const client = new ElevenLabsClient(env);

  it('sends the text, voice, model and key, and decodes the audio', async () => {
    const fetchSpy = mockFetch(
      Response.json({ audio_base64: Buffer.from('mp3').toString('base64'), alignment }),
    );

    const speech = await client.textToSpeech('Oi');

    const [url, init] = fetchSpy.mock.calls[0]!;
    expect(url).toBe('https://api.elevenlabs.io/v1/text-to-speech/voice-1/with-timestamps');
    expect(init?.headers).toMatchObject({ 'xi-api-key': 'test-key' });
    expect(JSON.parse(init?.body as string)).toEqual({
      text: 'Oi',
      model_id: 'eleven_multilingual_v2',
      voice_settings: { speed: 0.95, stability: 1, similarity_boost: 0.85, style: 0 },
    });
    expect(speech.audio.toString()).toBe('mp3');
    expect(speech.alignment).toEqual(alignment);
  });

  it('throws with the status when ElevenLabs rejects the request', async () => {
    mockFetch(new Response('invalid key', { status: 401 }));

    await expect(client.textToSpeech('Oi')).rejects.toThrow(/401/);
  });

  it('throws when the response is missing the alignment', async () => {
    mockFetch(Response.json({ audio_base64: '' }));

    await expect(client.textToSpeech('Oi')).rejects.toThrow(/alignment/);
  });
});
