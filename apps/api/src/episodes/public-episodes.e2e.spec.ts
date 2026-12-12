import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { eq } from 'drizzle-orm';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { AppModule } from '../app.module';
import { ENV } from '../config/config.module';
import { loadEnv } from '../config/env';
import { DRIZZLE, type Database } from '../db/drizzle.module';
import { episodes } from '../db/schema';
import { testDatabaseUrl } from '../test/db';

let app: INestApplication;
let db: Database;

// No guard override and no session cookie: these run as a logged-out visitor.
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

  app = moduleRef.createNestApplication();
  await app.init();
  db = app.get(DRIZZLE);
});

afterAll(async () => {
  await app.close();
});

beforeEach(async () => {
  await db.delete(episodes);
  await db.insert(episodes).values([
    {
      date: '2026-09-01',
      title: 'Older',
      slug: 'older',
      script: 'Olá.',
      coverColour: 'coral',
      status: 'published',
    },
    { date: '2026-09-08', title: 'Draft', slug: 'draft', script: 'Olá.', coverColour: 'jade' },
    {
      date: '2026-09-15',
      title: 'Newer',
      slug: 'newer',
      script: 'Olá.',
      coverColour: 'blue',
      status: 'published',
    },
  ]);
});

describe('/api/episodes', () => {
  it('lists only published episodes, newest first, without logging in', async () => {
    const res = await request(app.getHttpServer()).get('/api/episodes').expect(200);

    expect(res.body.episodes.map((episode: { slug: string }) => episode.slug)).toEqual([
      'newer',
      'older',
    ]);
    expect(res.body).toMatchObject({ page: 1, pageCount: 1 });
  });

  it('sends the story titles instead of the script and words', async () => {
    await db
      .update(episodes)
      .set({ words: [{ text: 'Chuva', start: 0, end: 0.5, title: true }] })
      .where(eq(episodes.slug, 'newer'));

    const res = await request(app.getHttpServer()).get('/api/episodes').expect(200);

    expect(res.body.episodes[0].storyTitles).toEqual(['Chuva']);
    expect(res.body.episodes[0]).not.toHaveProperty('script');
    expect(res.body.episodes[0]).not.toHaveProperty('words');
  });
});

describe('/api/episodes?page=', () => {
  it('splits the list into pages of 20', async () => {
    // 21 more, all in 2025, so with the 2 from beforeEach there are 23 published.
    await db.insert(episodes).values(
      Array.from({ length: 21 }, (_, index) => ({
        date: `2025-01-${String(index + 1).padStart(2, '0')}`,
        title: `Old ${index + 1}`,
        slug: `old-${index + 1}`,
        script: 'Olá.',
        coverColour: 'coral' as const,
        status: 'published',
      })),
    );

    const res = await request(app.getHttpServer()).get('/api/episodes?page=2').expect(200);

    expect(res.body).toMatchObject({ page: 2, pageCount: 2 });
    expect(res.body.episodes.map((episode: { slug: string }) => episode.slug)).toEqual([
      'old-3',
      'old-2',
      'old-1',
    ]);
  });

  it('400s on a page below 1', async () => {
    await request(app.getHttpServer()).get('/api/episodes?page=0').expect(400);
  });
});

describe('/api/episodes/:slug', () => {
  it('returns a published episode with its words', async () => {
    const words = [{ text: 'Olá.', start: 0, end: 0.5 }];
    await db.update(episodes).set({ words }).where(eq(episodes.slug, 'newer'));

    const res = await request(app.getHttpServer()).get('/api/episodes/newer').expect(200);

    expect(res.body).toMatchObject({ title: 'Newer', words });
    expect(res.body).not.toHaveProperty('script');
  });

  it('404s on a draft, the same as a slug that does not exist', async () => {
    await request(app.getHttpServer()).get('/api/episodes/draft').expect(404);
    await request(app.getHttpServer()).get('/api/episodes/nope').expect(404);
  });
});
