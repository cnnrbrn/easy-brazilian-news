import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { AppModule } from '../app.module';
import { AdminGuard } from '../auth/admin.guard';
import { ENV } from '../config/config.module';
import { loadEnv } from '../config/env';
import { DRIZZLE, type Database } from '../db/drizzle.module';
import { episodes } from '../db/schema';
import { testDatabaseUrl } from '../test/db';
import { TEXT_GENERATORS } from './copy.service';

// Only Claude has a key, and it never calls the real API.
const claude = { generate: vi.fn() };

let app: INestApplication;
let db: Database;
let episodeId: number;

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
    .overrideProvider(TEXT_GENERATORS)
    .useValue({ claude })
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
  claude.generate.mockReset();
  await db.delete(episodes);
  const [episode] = await db
    .insert(episodes)
    .values({
      date: '2026-09-18',
      title: 'Chuva',
      slug: 'chuva',
      script: 'Choveu muito.',
      coverColour: 'coral',
    })
    .returning({ id: episodes.id });
  episodeId = episode!.id;
});

describe('/api/admin copy', () => {
  it('lists only the providers with a key', async () => {
    const res = await request(app.getHttpServer()).get('/api/admin/copy-providers').expect(200);

    expect(res.body).toEqual({ providers: ['claude'] });
  });

  it('writes the field from the saved script', async () => {
    claude.generate.mockResolvedValue('Heavy rain.');

    const res = await request(app.getHttpServer())
      .post(`/api/admin/episodes/${episodeId}/copy`)
      .send({ field: 'summary', provider: 'claude' })
      .expect(200);

    expect(res.body).toEqual({ text: 'Heavy rain.' });
    expect(claude.generate).toHaveBeenCalledWith(
      expect.objectContaining({ input: 'Choveu muito.' }),
    );
  });

  it('400s for a provider with no key', async () => {
    await request(app.getHttpServer())
      .post(`/api/admin/episodes/${episodeId}/copy`)
      .send({ field: 'summary', provider: 'openai' })
      .expect(400);
  });

  it('502s with a message when the provider fails or breaks the length limit', async () => {
    claude.generate.mockRejectedValueOnce(new Error('overloaded'));
    const failed = await request(app.getHttpServer())
      .post(`/api/admin/episodes/${episodeId}/copy`)
      .send({ field: 'summary', provider: 'claude' })
      .expect(502);
    expect(failed.body.message).toMatch(/Claude couldn't write it/);

    claude.generate.mockResolvedValueOnce('x'.repeat(161));
    const tooLong = await request(app.getHttpServer())
      .post(`/api/admin/episodes/${episodeId}/copy`)
      .send({ field: 'metaDescription', provider: 'claude' })
      .expect(502);
    expect(tooLong.body.message).toMatch(/161 characters/);
  });
});
