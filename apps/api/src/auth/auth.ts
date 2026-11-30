import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { emailOTP } from 'better-auth/plugins/email-otp';

import type { Env } from '../config/env';
import type { Database } from '../db/drizzle.module';
import * as schema from '../db/schema';
import type { EmailSender } from '../email/email-sender';

/** Built from injected config and database, like every other service, so tests can use their own. */
export function createAuth(db: Database, env: Env, emailSender: EmailSender) {
  return betterAuth({
    database: drizzleAdapter(db, { provider: 'pg', usePlural: true, schema }),
    secret: env.BETTER_AUTH_SECRET,
    baseURL: env.BETTER_AUTH_URL,
    trustedOrigins: env.TRUSTED_ORIGINS,
    // Better Auth only enforces limits in production. In memory they would reset on every deploy.
    rateLimit: { storage: 'database' },
    plugins: [
      // Defaults: 6 digits, 5 minutes, 3 tries. Signing in with a code creates the account.
      emailOTP({
        storeOTP: 'hashed',
        async sendVerificationOTP({ email, otp, type }) {
          // Only sign-in is built; there are no passwords to reset.
          if (type !== 'sign-in') return;
          // Only admins can sign in until learner accounts are built, so nobody else gets a code
          // or an account. The reply is the same either way, so it doesn't reveal who is an admin.
          if (!env.ADMIN_EMAILS.includes(email.toLowerCase())) return;
          await emailSender.sendSignInCode(email, otp);
        },
      }),
    ],
  });
}

export type Auth = ReturnType<typeof createAuth>;
