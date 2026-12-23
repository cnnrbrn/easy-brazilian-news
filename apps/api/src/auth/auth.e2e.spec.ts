import { TOO_MANY_CODES_FOR_EMAIL_ERROR } from '@ebn/contracts';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { eq } from 'drizzle-orm';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { AppModule } from '../app.module';
import { ENV } from '../config/config.module';
import { loadEnv, type Env } from '../config/env';
import { configureApp } from '../configure-app';
import { DRIZZLE, type Database } from '../db/drizzle.module';
import { episodes, sessions, signInCodeSends, users, verifications } from '../db/schema';
import { EMAIL_SENDER, type EmailSender } from '../email/email-sender';
import { testDatabaseUrl } from '../test/db';
import { CODES_PER_EMAIL_PER_HOUR } from './limit-codes-per-email';

// Keeps the last code per address, so a test can read it like the user reads their email.
const sentCodes = new Map<string, string>();
const fakeEmailSender: EmailSender = {
  async sendSignInCode(email, code) {
    sentCodes.set(email, code);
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
        // Mixed case on purpose: sign-in lower-cases emails, and the guard must still match.
        ADMIN_EMAILS: 'Admin@Example.com',
      }),
    )
    .overrideProvider(EMAIL_SENDER)
    .useValue(fakeEmailSender)
    .compile();

  // Same setup as main.ts, so the order of auth and body parsing is what gets tested.
  app = moduleRef.createNestApplication<NestExpressApplication>({ bodyParser: false });
  configureApp(app);
  await app.init();
});

afterAll(async () => {
  await app.close();
});

// The tests send admin@example.com more codes than the per-email limit allows in an hour.
beforeEach(async () => {
  const db = app.get<Database>(DRIZZLE);
  await db.delete(signInCodeSends);
});

async function sendCode(email: string): Promise<string> {
  await request(app.getHttpServer())
    .post('/api/auth/email-otp/send-verification-otp')
    .send({ email, type: 'sign-in' })
    .expect(200);

  const code = sentCodes.get(email);
  if (code === undefined) throw new Error('No code was sent');
  return code;
}

/** Returns the session cookies, ready to send back with `.set('Cookie', ...)`. */
async function signInAs(email: string): Promise<string[]> {
  const code = await sendCode(email);
  const response = await request(app.getHttpServer())
    .post('/api/auth/sign-in/email-otp')
    .send({ email, otp: code })
    .expect(200);

  return response.get('Set-Cookie') ?? [];
}

describe('auth setup', () => {
  it('serves Better Auth under /api/auth', async () => {
    const response = await request(app.getHttpServer()).get('/api/auth/ok').expect(200);

    expect(response.body).toEqual({ ok: true });
  });

  it('still parses JSON bodies for the other routes', async () => {
    const db = app.get<Database>(DRIZZLE);
    await db.delete(episodes);
    const cookies = await signInAs('admin@example.com');

    const response = await request(app.getHttpServer())
      .post('/api/admin/episodes')
      .set('Cookie', cookies)
      .send({ date: '2026-09-18', title: 'Ação no Congresso', script: 'Olá.' })
      .expect(201);

    expect(response.body).toMatchObject({ title: 'Ação no Congresso' });
  });
});

describe('sign in with an email code', () => {
  const email = 'admin@example.com';

  beforeEach(async () => {
    const db = app.get<Database>(DRIZZLE);
    await db.delete(users);
    await db.delete(verifications);
    sentCodes.clear();
  });

  it('signs in with the emailed code, creating the user and a session cookie', async () => {
    const code = await sendCode(email);

    const response = await request(app.getHttpServer())
      .post('/api/auth/sign-in/email-otp')
      .send({ email, otp: code })
      .expect(200);

    expect(String(response.headers['set-cookie'])).toContain('better-auth.session_token=');
    const db = app.get<Database>(DRIZZLE);
    const created = await db.select().from(users).where(eq(users.email, email));
    expect(created).toHaveLength(1);
  });

  it('stores the code hashed, so a leaked database holds no working codes', async () => {
    const code = await sendCode(email);

    const db = app.get<Database>(DRIZZLE);
    const [stored] = await db.select().from(verifications);
    expect(stored?.value).toBeDefined();
    expect(stored?.value).not.toContain(code);
  });

  it('sends a code to an email not on the allowlist, so learners can sign in', async () => {
    await sendCode('learner@example.com');

    expect(sentCodes.has('learner@example.com')).toBe(true);
  });

  it('rejects a wrong code and sets no session cookie', async () => {
    const code = await sendCode(email);
    const wrongCode = code === '000000' ? '111111' : '000000';

    const response = await request(app.getHttpServer())
      .post('/api/auth/sign-in/email-otp')
      .send({ email, otp: wrongCode });

    expect(response.status).toBe(400);
    expect(response.headers['set-cookie']).toBeUndefined();
  });
});

describe('codes per email', () => {
  const email = 'ana@example.com';
  const ONE_HOUR_MS = 60 * 60 * 1000;

  beforeEach(() => {
    sentCodes.clear();
  });

  function requestCode(emailAsTyped: string) {
    return request(app.getHttpServer())
      .post('/api/auth/email-otp/send-verification-otp')
      .send({ email: emailAsTyped, type: 'sign-in' });
  }

  async function recordCodesSent(times: number, sentAt: Date) {
    const db = app.get<Database>(DRIZZLE);
    const rows = Array.from({ length: times }, () => ({ email, sentAt }));
    await db.insert(signInCodeSends).values(rows);
  }

  it('refuses one more code than the limit within an hour, and sends no email', async () => {
    for (let sent = 0; sent < CODES_PER_EMAIL_PER_HOUR; sent++) {
      await requestCode(email).expect(200);
    }
    sentCodes.clear();

    const response = await requestCode(email).expect(429);

    expect(response.body.code).toBe(TOO_MANY_CODES_FOR_EMAIL_ERROR);
    expect(sentCodes.size).toBe(0);
  });

  it('counts the same email in capitals as the same email', async () => {
    await recordCodesSent(CODES_PER_EMAIL_PER_HOUR, new Date());

    await requestCode('Ana@Example.com').expect(429);
  });

  it('sends again once the oldest code is more than an hour old', async () => {
    const justOverAnHourAgo = new Date(Date.now() - ONE_HOUR_MS - 60_000);
    await recordCodesSent(1, justOverAnHourAgo);
    await recordCodesSent(CODES_PER_EMAIL_PER_HOUR - 1, new Date());

    await requestCode(email).expect(200);

    expect(sentCodes.has(email)).toBe(true);
  });
});

describe('delete account', () => {
  const email = 'learner@example.com';
  const TWO_DAYS_MS = 2 * 24 * 60 * 60 * 1000;

  beforeEach(async () => {
    const db = app.get<Database>(DRIZZLE);
    await db.delete(users);
    sentCodes.clear();
  });

  function deleteAccount(cookies: string[]) {
    return request(app.getHttpServer())
      .post('/api/auth/delete-user')
      .set('Cookie', cookies)
      .send({});
  }

  it('deletes the user, their sessions and every row with their email', async () => {
    const cookies = await signInAs(email);

    await deleteAccount(cookies).expect(200);

    const db = app.get<Database>(DRIZZLE);
    expect(await db.select().from(users)).toHaveLength(0);
    expect(await db.select().from(sessions)).toHaveLength(0);
    expect(await db.select().from(signInCodeSends)).toHaveLength(0);
  });

  it('refuses a sign-in more than a day old, so an old stolen cookie cannot delete', async () => {
    const cookies = await signInAs(email);
    const db = app.get<Database>(DRIZZLE);
    await db.update(sessions).set({ createdAt: new Date(Date.now() - TWO_DAYS_MS) });

    const response = await deleteAccount(cookies).expect(400);

    expect(response.body.code).toBe('SESSION_EXPIRED');
    expect(await db.select().from(users)).toHaveLength(1);
  });
});

describe('signed-in guard', () => {
  beforeEach(async () => {
    const db = app.get<Database>(DRIZZLE);
    await db.delete(users);
    sentCodes.clear();
  });

  it('401s the PDF without a session', async () => {
    await request(app.getHttpServer()).get('/api/episodes/no-such-episode/pdf').expect(401);
  });

  it('lets a learner through to the PDF', async () => {
    const cookies = await signInAs('learner@example.com');

    // 404, not 401: the guard let them in, and there is no episode to print.
    await request(app.getHttpServer())
      .get('/api/episodes/no-such-episode/pdf')
      .set('Cookie', cookies)
      .expect(404);
  });
});

describe('admin guard', () => {
  beforeEach(async () => {
    const db = app.get<Database>(DRIZZLE);
    await db.delete(users);
    sentCodes.clear();
  });

  it('401s without a session', async () => {
    await request(app.getHttpServer()).get('/api/admin/episodes').expect(401);
  });

  it('403s for a learner, who can sign in but is not on the allowlist', async () => {
    const cookies = await signInAs('learner@example.com');

    await request(app.getHttpServer())
      .get('/api/admin/episodes')
      .set('Cookie', cookies)
      .expect(403);
  });

  it('403s for a session whose email has left the allowlist', async () => {
    // Signs in while on the list, then is removed, as when an admin is taken off ADMIN_EMAILS.
    const env = app.get<Env>(ENV);
    env.ADMIN_EMAILS.push('former@example.com');
    const cookies = await signInAs('former@example.com');
    env.ADMIN_EMAILS.pop();

    await request(app.getHttpServer())
      .get('/api/admin/episodes')
      .set('Cookie', cookies)
      .expect(403);
  });

  it('lets in an email on the allowlist', async () => {
    const cookies = await signInAs('admin@example.com');

    await request(app.getHttpServer())
      .get('/api/admin/episodes')
      .set('Cookie', cookies)
      .expect(200);
  });
});

describe('admin check', () => {
  beforeEach(async () => {
    const db = app.get<Database>(DRIZZLE);
    await db.delete(users);
    sentCodes.clear();
  });

  it('401s without a session', async () => {
    await request(app.getHttpServer()).get('/api/admin/me').expect(401);
  });

  it('403s for a learner', async () => {
    const cookies = await signInAs('learner@example.com');

    await request(app.getHttpServer()).get('/api/admin/me').set('Cookie', cookies).expect(403);
  });

  it('204s for an admin', async () => {
    const cookies = await signInAs('admin@example.com');

    await request(app.getHttpServer()).get('/api/admin/me').set('Cookie', cookies).expect(204);
  });
});
