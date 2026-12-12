import { type INestApplication, Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { AppModule } from '../app.module';
import { AdminGuard } from '../auth/admin.guard';
import { ENV } from '../config/config.module';
import { loadEnv } from '../config/env';
import { DRIZZLE, type Database } from '../db/drizzle.module';
import { scriptPrompts } from '../db/schema';
import { testDatabaseUrl } from '../test/db';
import { ModelError, SCRIPT_MODELS } from './script-models';

// Never the real API.
const writer = { write: vi.fn() };
const checker = { check: vi.fn() };

let app: INestApplication;
let db: Database;

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(ENV)
    .useValue(
      loadEnv({
        NODE_ENV: 'test',
        DATABASE_URL: testDatabaseUrl(),
        ELEVENLABS_API_KEY: 'test-key',
        ELEVENLABS_VOICE_ID: 'test-voice',
        RENDER_TOKEN: 'test-render-token-that-is-32-chars',
        BETTER_AUTH_SECRET: 'test-auth-secret-that-is-32-chars',
        BETTER_AUTH_URL: 'http://localhost:3000',
      }),
    )
    .overrideProvider(SCRIPT_MODELS)
    .useValue({ writers: { claude: writer }, checkers: { claude: checker } })
    // auth.e2e.spec.ts tests the guard.
    .overrideGuard(AdminGuard)
    .useValue({ canActivate: () => true })
    .compile();

  app = moduleRef.createNestApplication();
  await app.init();
  db = app.get(DRIZZLE);
});

afterAll(async () => {
  await app.close();
});

beforeEach(async () => {
  writer.write.mockReset();
  checker.check.mockReset();
  await db.delete(scriptPrompts);
});

describe('POST /api/admin/scripts/draft', () => {
  it('refuses, and calls no model, until the prompts are saved', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/admin/scripts/draft')
      .send({ storyCount: 3, topics: '', spanish: false, writer: 'claude', checker: 'claude' })
      .expect(400);

    expect(res.body.message).toBe('Save the writer and checker prompts on the Prompts page first.');
    expect(writer.write).not.toHaveBeenCalled();
    expect(checker.check).not.toHaveBeenCalled();
  });

  describe('when a model fails', () => {
    const draft = {
      storyCount: 2,
      topics: '',
      spanish: false,
      writer: 'claude',
      checker: 'claude',
    };

    beforeEach(async () => {
      await db.insert(scriptPrompts).values({
        writerPrompt: 'Write.',
        checkerPrompt: 'Check.',
        allowedSites: ['brasildefato.com.br'],
      });
      // Keeps the expected failures out of the test output.
      vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    });

    it("shows the model's reason, so the admin knows what to fix", async () => {
      writer.write.mockRejectedValue(new ModelError('Claude said: Your credit balance is too low'));

      const res = await request(app.getHttpServer())
        .post('/api/admin/scripts/draft')
        .send(draft)
        .expect(502);

      expect(res.body.message).toBe(
        'Writing the stories failed. Claude said: Your credit balance is too low',
      );
    });

    it('hides any other error behind Try again', async () => {
      writer.write.mockRejectedValue(new Error('stories.0.title: too short'));

      const res = await request(app.getHttpServer())
        .post('/api/admin/scripts/draft')
        .send(draft)
        .expect(502);

      expect(res.body.message).toBe('Writing the stories failed. Try again.');
    });

    it("sends the writer's stories back unchecked when checking fails", async () => {
      const source = { title: 'Uma página', url: 'https://www.brasildefato.com.br/real' };
      writer.write.mockResolvedValue([
        { title: 'Primeira', sentences: ['Uma frase.'], sources: [source] },
        { title: 'Segunda', sentences: ['Outra frase.'], sources: [source] },
      ]);
      checker.check.mockRejectedValue(new ModelError('DeepSeek sent empty JSON 3 times.'));

      const res = await request(app.getHttpServer())
        .post('/api/admin/scripts/draft')
        .send(draft)
        .expect(200);

      expect(res.body.script).toContain('# Primeira');
      expect(res.body.sources).toEqual([source]);
      expect(res.body.uncheckedReason).toBe('DeepSeek sent empty JSON 3 times.');
    });
  });
});
