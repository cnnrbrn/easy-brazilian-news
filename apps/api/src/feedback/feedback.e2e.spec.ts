import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { AppModule } from '../app.module';
import { ENV } from '../config/config.module';
import { loadEnv } from '../config/env';
import { configureApp } from '../configure-app';
import { EMAIL_SENDER, type EmailSender, type Feedback } from '../email/email-sender';
import { testDatabaseUrl } from '../test/db';
import { FEEDBACK_INBOX } from './feedback.service';

// Records what would have been emailed, like an inbox.
const sent: { to: string; feedback: Feedback }[] = [];
const fakeEmailSender: EmailSender = {
  async sendSignInCode() {},
  async sendFeedback(to, feedback) {
    sent.push({ to, feedback });
  },
};

let app: NestExpressApplication;

// No session cookie: these run as a logged-out visitor.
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
    .compile();

  app = moduleRef.createNestApplication<NestExpressApplication>({ bodyParser: false });
  configureApp(app);
  await app.init();
});

afterAll(async () => {
  await app.close();
});

beforeEach(() => {
  sent.length = 0;
});

describe('POST /api/feedback', () => {
  it('emails the message to the inbox', async () => {
    await request(app.getHttpServer())
      .post('/api/feedback')
      .send({ message: 'Love it', email: 'ana@example.com', page: '/episodes/chuva' })
      .expect(204);

    expect(sent).toEqual([
      {
        to: FEEDBACK_INBOX,
        feedback: { message: 'Love it', email: 'ana@example.com', page: '/episodes/chuva' },
      },
    ]);
  });

  it('answers a bot that filled the honeypot like a person, but sends nothing', async () => {
    await request(app.getHttpServer())
      .post('/api/feedback')
      .send({ message: 'Buy now', website: 'https://spam.example' })
      .expect(204);

    expect(sent).toEqual([]);
  });

  it('rejects an empty message', async () => {
    await request(app.getHttpServer()).post('/api/feedback').send({ message: '  ' }).expect(400);

    expect(sent).toEqual([]);
  });

  it('allows each visitor 5 messages, counted by the forwarded IP address', async () => {
    function sendFrom(ip: string) {
      return request(app.getHttpServer())
        .post('/api/feedback')
        .set('X-Forwarded-For', ip)
        .send({ message: 'Oi' });
    }

    for (let count = 1; count <= 5; count++) {
      await sendFrom('203.0.113.1').expect(204);
    }
    await sendFrom('203.0.113.1').expect(429);
    // Someone else isn't blocked by the first visitor's limit.
    await sendFrom('203.0.113.2').expect(204);

    expect(sent).toHaveLength(6);
  });
});
