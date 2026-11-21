import { describe, expect, it } from 'vitest';

import { loadEnv } from './env';

const valid = {
  DATABASE_URL: 'postgresql://ebn:ebn@localhost:5432/ebn',
  ELEVENLABS_API_KEY: 'test-key',
  ELEVENLABS_VOICE_ID: 'test-voice',
  RENDER_TOKEN: 'test-render-token-that-is-32-chars',
  BETTER_AUTH_SECRET: 'test-auth-secret-that-is-32-chars',
  BETTER_AUTH_URL: 'http://localhost:3000',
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

  it('throws when the auth secret is too short to be safe', () => {
    expect(() => loadEnv({ ...valid, BETTER_AUTH_SECRET: 'short' })).toThrow(/BETTER_AUTH_SECRET/);
  });

  it('splits trusted origins on commas and drops blanks', () => {
    const env = loadEnv({
      ...valid,
      TRUSTED_ORIGINS: 'http://localhost:5173, https://admin.example.com,',
    });

    expect(env.TRUSTED_ORIGINS).toEqual(['http://localhost:5173', 'https://admin.example.com']);
  });

  it('lower-cases admin emails, since sign-in lower-cases the user email', () => {
    const env = loadEnv({ ...valid, ADMIN_EMAILS: 'Connor@Example.com' });

    expect(env.ADMIN_EMAILS).toEqual(['connor@example.com']);
  });

  it('throws on an unknown NODE_ENV', () => {
    expect(() => loadEnv({ ...valid, NODE_ENV: 'staging' })).toThrow(/NODE_ENV/);
  });
});
