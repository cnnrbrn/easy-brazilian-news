import { EXPLANATIONS_PER_DAY_LOGGED_OUT } from '@ebn/contracts';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, expect, it } from 'vitest';

import { AppModule } from '../app.module';
import { ENV } from '../config/config.module';
import { loadEnv } from '../config/env';
import { configureApp } from '../configure-app';
import { DRIZZLE, type Database } from '../db/drizzle.module';
import { episodes, explanationUses } from '../db/schema';
import { testDatabaseUrl } from '../test/db';
import { EXPLANATION_GENERATOR } from './explanations.service';

let app: NestExpressApplication;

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
    .overrideProvider(EXPLANATION_GENERATOR)
    .useValue({ generate: async () => 'A bank, not a bench.' })
    .compile();

  app = moduleRef.createNestApplication<NestExpressApplication>({ bodyParser: false });
  configureApp(app);
  await app.init();

  const db = app.get<Database>(DRIZZLE);
  await db.delete(explanationUses);
  await db.delete(episodes);
  await db.insert(episodes).values({
    date: '2026-09-01',
    title: 'Banks',
    slug: 'banks',
    script: 'O banco fechou.',
    coverColour: 'coral',
    status: 'published',
    words: [
      { text: 'O', start: 0, end: 1 },
      { text: 'banco', start: 1, end: 2 },
      { text: 'fechou.', start: 2, end: 3 },
    ],
  });
});

afterAll(async () => {
  await app.close();
});

function explain(transcriptPosition: number) {
  return request(app.getHttpServer())
    .post('/api/episodes/banks/explanations')
    .set('X-Forwarded-For', '203.0.113.1')
    .send({ transcriptPosition });
}

it("explains words up to the daily limit, and doesn't count a word that isn't there", async () => {
  await explain(99).expect(404);

  for (let used = 0; used < EXPLANATIONS_PER_DAY_LOGGED_OUT; used++) {
    const response = await explain(1).expect(200);
    expect(response.body).toEqual({ explanation: 'A bank, not a bench.' });
  }
  await explain(1).expect(429);
});
