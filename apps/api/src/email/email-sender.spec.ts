import { describe, expect, it } from 'vitest';

import { loadEnv } from '../config/env';
import { createEmailSender, LogEmailSender } from './email-sender';

const valid = {
  DATABASE_URL: 'postgresql://ebn:ebn@localhost:5432/ebn',
  ELEVENLABS_API_KEY: 'test-key',
  ELEVENLABS_VOICE_ID: 'test-voice',
  RENDER_TOKEN: 'test-render-token-that-is-32-chars',
  BETTER_AUTH_SECRET: 'test-auth-secret-that-is-32-chars',
  BETTER_AUTH_URL: 'http://localhost:3000',
};

describe('createEmailSender', () => {
  it('logs codes in development', () => {
    expect(createEmailSender(loadEnv(valid))).toBeInstanceOf(LogEmailSender);
  });

  it('refuses to start in production rather than log codes', () => {
    expect(() => createEmailSender(loadEnv({ ...valid, NODE_ENV: 'production' }))).toThrow(
      /production/,
    );
  });
});
