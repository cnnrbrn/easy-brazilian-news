import { TRANSLATIONS_PER_DAY_LOGGED_OUT } from '@ebn/contracts';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, expect, it } from 'vitest';

import { AppModule } from '../app.module';
import { ENV } from '../config/config.module';
import { loadEnv } from '../config/env';
import { configureApp } from '../configure-app';
import { DRIZZLE, type Database } from '../db/drizzle.module';
import { episodes, signInCodeSends, translationUses } from '../db/schema';
import { EMAIL_SENDER, type EmailSender } from '../email/email-sender';
import { testDatabaseUrl } from '../test/db';
import { DeepLClient } from './deepl.client';

let sentCode = '';
const fakeEmailSender: EmailSender = {
  async sendSignInCode(_email, code) {
    sentCode = code;
  },
  async sendFeedback() {},
};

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
    .overrideProvider(EMAIL_SENDER)
    .useValue(fakeEmailSender)
    .overrideProvider(DeepLClient)
    .useValue({ translateWord: async (word: string) => `${word} in English` })
    .compile();

  app = moduleRef.createNestApplication<NestExpressApplication>({ bodyParser: false });
  configureApp(app);
  await app.init();

  const db = app.get<Database>(DRIZZLE);
  await db.delete(translationUses);
  await db.delete(signInCodeSends);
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

async function signIn(): Promise<string[]> {
  const email = 'learner@example.com';
  await request(app.getHttpServer())
    .post('/api/auth/email-otp/send-verification-otp')
    .send({ email, type: 'sign-in' })
    .expect(200);
  const response = await request(app.getHttpServer())
    .post('/api/auth/sign-in/email-otp')
    .send({ email, otp: sentCode })
    .expect(200);

  return response.get('Set-Cookie') ?? [];
}

function translateFrom(ipAddress: string) {
  return request(app.getHttpServer())
    .post('/api/episodes/banks/translations')
    .set('X-Forwarded-For', ipAddress)
    .send({ transcriptPosition: 1 });
}

it('counts logged-out readers by IP address and logged-in readers by account', async () => {
  const response = await translateFrom('203.0.113.1').expect(200);
  expect(response.body).toEqual({ translation: 'banco in English' });

  for (let used = 1; used < TRANSLATIONS_PER_DAY_LOGGED_OUT; used++) {
    await translateFrom('203.0.113.1').expect(200);
  }
  await translateFrom('203.0.113.1').expect(429);
  await translateFrom('203.0.113.2').expect(200);

  // The same IP address that just ran out, now signed in.
  await translateFrom('203.0.113.1')
    .set('Cookie', await signIn())
    .expect(200);
});
