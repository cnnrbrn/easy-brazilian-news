import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { eq } from 'drizzle-orm';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { AppModule } from '../app.module';
import { AdminGuard } from '../auth/admin.guard';
import { ENV } from '../config/config.module';
import { loadEnv } from '../config/env';
import { DRIZZLE, type Database } from '../db/drizzle.module';
import { episodes } from '../db/schema';
import { testDatabaseUrl } from '../test/db';

const base = '/api/admin/episodes';
const input = { date: '2026-09-18', title: 'Ação no Congresso', script: 'Olá.' };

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
    // These tests cover the episode routes, not who may call them: auth.e2e.spec.ts tests the guard.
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
  await db.delete(episodes);
});

describe('/api/admin/episodes', () => {
  it('creates, reads, updates and deletes an episode', async () => {
    const created = await request(app.getHttpServer()).post(base).send(input).expect(201);
    const url = `${base}/${created.body.id}`;

    await request(app.getHttpServer())
      .get(base)
      .expect(200)
      .expect((res) => {
        expect(res.body).toHaveLength(1);
      });

    await request(app.getHttpServer())
      .patch(url)
      .send({ title: 'Novo' })
      .expect(200)
      .expect((res) => expect(res.body.title).toBe('Novo'));

    await request(app.getHttpServer()).delete(url).expect(204);
    await request(app.getHttpServer()).get(url).expect(404);
  });

  it('gives a new episode the colour after the one with the newest date', async () => {
    // The older episode goes in last, so this also checks it isn't using the last one created.
    await db.insert(episodes).values([
      { date: '2026-09-11', title: 'Newest', slug: 'newest', script: 'Olá.', coverColour: 'pink' },
      { date: '2026-09-04', title: 'Older', slug: 'older', script: 'Olá.', coverColour: 'blue' },
    ]);

    const created = await request(app.getHttpServer()).post(base).send(input).expect(201);

    const [row] = await db
      .select({ coverColour: episodes.coverColour })
      .from(episodes)
      .where(eq(episodes.id, created.body.id));
    expect(row?.coverColour).toBe('sand');
  });

  it('400s naming the bad field', async () => {
    const res = await request(app.getHttpServer())
      .post(base)
      .send({ ...input, date: '18/09/2026' })
      .expect(400);

    expect(res.body.errors).toEqual([expect.objectContaining({ field: 'date' })]);
  });

  it('400s on a date that does not exist', async () => {
    await request(app.getHttpServer())
      .post(base)
      .send({ ...input, date: '2026-02-30' })
      .expect(400);
  });

  it('400s on a field the client does not own', async () => {
    await request(app.getHttpServer())
      .post(base)
      .send({ ...input, slug: 'mine' })
      .expect(400);
  });

  it('400s if the line-breaks body includes words', async () => {
    await request(app.getHttpServer())
      .put(`${base}/1/line-breaks`)
      .send({ lineBreaks: [0], words: [] })
      .expect(400);
  });

  it('400s on an empty update', async () => {
    await request(app.getHttpServer()).patch(`${base}/1`).send({}).expect(400);
  });

  it('400s on a non-numeric id', async () => {
    await request(app.getHttpServer()).get(`${base}/abc`).expect(400);
  });

  it('409s on a duplicate date', async () => {
    await request(app.getHttpServer()).post(base).send(input).expect(201);
    await request(app.getHttpServer())
      .post(base)
      .send({ ...input, title: 'Outra' })
      .expect(409);
  });
});
