import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { AppModule } from '../app.module';
import { ENV } from '../config/config.module';
import { loadEnv } from '../config/env';
import { configureApp } from '../configure-app';
import { DRIZZLE, type Database } from '../db/drizzle.module';
import { episodes } from '../db/schema';
import { testDatabaseUrl } from '../test/db';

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
    .compile();

  // Same setup as main.ts, so the order of auth and body parsing is what gets tested.
  app = moduleRef.createNestApplication<NestExpressApplication>({ bodyParser: false });
  configureApp(app);
  await app.init();
});

afterAll(async () => {
  await app.close();
});

describe('auth setup', () => {
  it('serves Better Auth under /api/auth', async () => {
    const response = await request(app.getHttpServer()).get('/api/auth/ok').expect(200);

    expect(response.body).toEqual({ ok: true });
  });

  it('still parses JSON bodies for the other routes', async () => {
    const db = app.get<Database>(DRIZZLE);
    await db.delete(episodes);

    const response = await request(app.getHttpServer())
      .post('/api/admin/episodes')
      .send({ date: '2026-09-18', title: 'Ação no Congresso', script: 'Olá.' })
      .expect(201);

    expect(response.body).toMatchObject({ title: 'Ação no Congresso' });
  });
});
