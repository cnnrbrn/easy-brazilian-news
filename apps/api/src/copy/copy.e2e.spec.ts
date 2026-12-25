import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { eq } from 'drizzle-orm';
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

  it('writes the field from the script it is sent', async () => {
    claude.generate.mockResolvedValue('Heavy rain.');

    const res = await request(app.getHttpServer())
      .post('/api/admin/copy')
      .send({ field: 'summary', provider: 'claude', script: 'Ventou muito.' })
      .expect(200);

    expect(res.body).toEqual({ text: 'Heavy rain.' });
    expect(claude.generate).toHaveBeenCalledWith(
      expect.objectContaining({ input: 'Ventou muito.' }),
    );
  });

  it('400s for a provider with no key', async () => {
    await request(app.getHttpServer())
      .post('/api/admin/copy')
      .send({ field: 'summary', provider: 'openai', script: 'Choveu muito.' })
      .expect(400);
  });

  it('502s with a message when the provider fails or breaks the length limit', async () => {
    claude.generate.mockRejectedValueOnce(new Error('overloaded'));
    const failed = await request(app.getHttpServer())
      .post('/api/admin/copy')
      .send({ field: 'summary', provider: 'claude', script: 'Choveu muito.' })
      .expect(502);
    expect(failed.body.message).toMatch(/Claude couldn't write it/);

    claude.generate.mockResolvedValueOnce('x'.repeat(161));
    const tooLong = await request(app.getHttpServer())
      .post('/api/admin/copy')
      .send({ field: 'metaDescription', provider: 'claude', script: 'Choveu muito.' })
      .expect(502);
    expect(tooLong.body.message).toMatch(/161 characters/);
  });
});

describe('/api/admin youtube copy', () => {
  async function withAudioAndSummary() {
    await db
      .update(episodes)
      .set({
        script: '# Chuva\nChoveu muito.\nPor hoje é só.',
        summary: '<p>Heavy rain.</p>',
        words: [
          { text: 'Chuva', start: 0.5, end: 1, title: true },
          { text: 'Choveu', start: 2, end: 2.5 },
          { text: 'muito.', start: 2.5, end: 3 },
          { text: 'Por', start: 70, end: 70.2 },
          { text: 'hoje', start: 70.2, end: 70.4 },
          { text: 'é', start: 70.4, end: 70.5 },
          { text: 'só.', start: 70.5, end: 71 },
        ],
      })
      .where(eq(episodes.id, episodeId));
  }

  // The slug and summary differ from the saved ones, like unsaved edits in the form.
  const input = {
    provider: 'claude',
    prefix: 'Slow Portuguese News',
    slug: 'chuva-forte',
    summary: '<p>Heavy rain in Rio.</p>',
  };

  it('400s before the audio exists', async () => {
    const res = await request(app.getHttpServer())
      .post(`/api/admin/episodes/${episodeId}/youtube-copy`)
      .send(input)
      .expect(400);
    expect(res.body.message).toBe('Generate the audio first.');
  });

  it('400s when the summary sent is empty, even with one saved', async () => {
    await withAudioAndSummary();

    const res = await request(app.getHttpServer())
      .post(`/api/admin/episodes/${episodeId}/youtube-copy`)
      .send({ ...input, summary: '<p></p>' })
      .expect(400);
    expect(res.body.message).toBe('Write the summary first.');
  });

  it('builds the title and description from the English titles', async () => {
    await withAudioAndSummary();
    claude.generate.mockResolvedValue('Heavy Rain\n');

    const res = await request(app.getHttpServer())
      .post(`/api/admin/episodes/${episodeId}/youtube-copy`)
      .send(input)
      .expect(200);

    expect(res.body.youtubeTitle).toBe('Slow Portuguese News: Heavy Rain');
    expect(res.body.youtubeDescription).toContain('0:00 Intro\n0:00 Heavy Rain\n1:10 Goodbye');
    // The slug and summary sent from the form, not the saved ones.
    expect(res.body.youtubeDescription).toContain('/chuva-forte');
    expect(res.body.youtubeDescription).toContain('Heavy rain in Rio.');
  });

  it('502s when the titles do not match the stories', async () => {
    await withAudioAndSummary();
    claude.generate.mockResolvedValue('Heavy Rain\nFloods');

    const res = await request(app.getHttpServer())
      .post(`/api/admin/episodes/${episodeId}/youtube-copy`)
      .send(input)
      .expect(502);
    expect(res.body.message).toMatch(/one title per story/);
  });
});
