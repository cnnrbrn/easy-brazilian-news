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

const token = 'test-render-token-that-is-32-chars';
const words = [
  { text: 'Bom', start: 0, end: 0.4 },
  { text: 'dia.', start: 0.4, end: 0.9, lineBreak: true as const },
];
const audio = Buffer.from('fake mp3 bytes');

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
        RENDER_TOKEN: token,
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
});

async function insertEpisode(values: Partial<typeof episodes.$inferInsert> = {}) {
  const [row] = await db
    .insert(episodes)
    .values({
      date: '2026-11-07',
      title: 'Bom dia',
      slug: 'bom-dia',
      script: 'Bom dia.',
      coverColour: 'coral',
      ...values,
    })
    .returning({ id: episodes.id });

  return row!; // An insert that didn't throw returned its row.
}

describe('GET /api/render/episodes/:id', () => {
  it('refuses a request without the token', async () => {
    const { id } = await insertEpisode({ words, audioData: audio });

    await request(app.getHttpServer()).get(`/api/render/episodes/${id}`).expect(401);
  });

  it('refuses a wrong token of the same length', async () => {
    const { id } = await insertEpisode({ words, audioData: audio });

    await request(app.getHttpServer())
      .get(`/api/render/episodes/${id}`)
      .set('Authorization', `Bearer ${token.slice(0, -1)}X`)
      .expect(401);
  });

  it('returns the words and audio', async () => {
    const { id } = await insertEpisode({ words, audioData: audio });

    const response = await request(app.getHttpServer())
      .get(`/api/render/episodes/${id}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(response.body.words).toEqual(words);
    expect(Buffer.from(response.body.audioBase64, 'base64')).toEqual(audio);
  });

  it('returns 409 until the episode has audio', async () => {
    const { id } = await insertEpisode();

    await request(app.getHttpServer())
      .get(`/api/render/episodes/${id}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(409);
  });
});

describe('POST /api/render/episodes/:id/done', () => {
  it('marks the episode as rendered', async () => {
    const { id } = await insertEpisode({ words, audioData: audio });

    await request(app.getHttpServer())
      .post(`/api/render/episodes/${id}/done`)
      .set('Authorization', `Bearer ${token}`)
      .expect(204);

    const [row] = await db
      .select({ renderStatus: episodes.renderStatus, renderedAt: episodes.renderedAt })
      .from(episodes)
      .where(eq(episodes.id, id));
    expect(row?.renderStatus).toBe('done');
    expect(row?.renderedAt).toBeInstanceOf(Date);
  });

  it('refuses a request without the token', async () => {
    const { id } = await insertEpisode({ words, audioData: audio });

    await request(app.getHttpServer()).post(`/api/render/episodes/${id}/done`).expect(401);
  });
});
