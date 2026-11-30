import { describe, expect, it } from 'vitest';

import { loadEnv } from '../config/env';
import { createTextGenerators } from './text-generators';

const valid = {
  DATABASE_URL: 'postgresql://ebn:ebn@localhost:5432/ebn',
  ELEVENLABS_API_KEY: 'test-key',
  ELEVENLABS_VOICE_ID: 'test-voice',
  RENDER_TOKEN: 'test-render-token-that-is-32-chars',
  BETTER_AUTH_SECRET: 'test-auth-secret-that-is-32-chars',
  BETTER_AUTH_URL: 'http://localhost:3000',
};

describe('createTextGenerators', () => {
  it('offers only the providers whose key is set', () => {
    const generators = createTextGenerators(
      loadEnv({ ...valid, ANTHROPIC_API_KEY: 'sk-ant-test', DEEPSEEK_API_KEY: 'sk-test' }),
    );

    expect(Object.keys(generators)).toEqual(['claude', 'deepseek']);
  });
});
