import { describe, expect, it } from 'vitest';

import { loadEnv } from './env';

const valid = {
  DATABASE_URL: 'postgresql://ebn:ebn@localhost:5432/ebn',
  ELEVENLABS_API_KEY: 'test-key',
  ELEVENLABS_VOICE_ID: 'test-voice',
  RENDER_TOKEN: 'test-render-token-that-is-32-chars',
};

describe('loadEnv', () => {
  it('applies defaults for optional variables', () => {
    const env = loadEnv(valid);

    expect(env.NODE_ENV).toBe('development');
    expect(env.PORT).toBe(3000);
  });

  it('coerces PORT from a string', () => {
    const env = loadEnv({ ...valid, PORT: '8080' });

    expect(env.PORT).toBe(8080);
  });

  it('throws when DATABASE_URL is missing', () => {
    expect(() => loadEnv({})).toThrow(/DATABASE_URL/);
  });

  it('throws when DATABASE_URL is not a postgres connection string', () => {
    expect(() => loadEnv({ ...valid, DATABASE_URL: 'mysql://localhost:3306/ebn' })).toThrow(
      /postgresql/,
    );
  });

  it('throws when the ElevenLabs API key is missing', () => {
    expect(() => loadEnv({ ...valid, ELEVENLABS_API_KEY: undefined })).toThrow(
      /ELEVENLABS_API_KEY/,
    );
  });

  it('throws when the render token is too short to be safe', () => {
    expect(() => loadEnv({ ...valid, RENDER_TOKEN: 'short' })).toThrow(/RENDER_TOKEN/);
  });

  it('throws on an unknown NODE_ENV', () => {
    expect(() => loadEnv({ ...valid, NODE_ENV: 'staging' })).toThrow(/NODE_ENV/);
  });
});
