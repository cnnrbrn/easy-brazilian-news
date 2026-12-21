import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { emailOTP } from 'better-auth/plugins/email-otp';
import { eq } from 'drizzle-orm';

import type { Env } from '../config/env';
import type { Database } from '../db/drizzle.module';
import * as schema from '../db/schema';
import type { EmailSender } from '../email/email-sender';
import { limitCodesPerEmail } from './limit-codes-per-email';

/** Built from injected config and database, like every other service, so tests can use their own. */
export function createAuth(db: Database, env: Env, emailSender: EmailSender) {
  return betterAuth({
    database: drizzleAdapter(db, { provider: 'pg', usePlural: true, schema }),
    secret: env.BETTER_AUTH_SECRET,
    baseURL: env.BETTER_AUTH_URL,
    trustedOrigins: env.TRUSTED_ORIGINS,
    // Better Auth only enforces limits in production. In memory they would reset on every deploy.
    rateLimit: { storage: 'database' },
    // Runs in every environment, unlike the per-IP limit above.
    hooks: { before: limitCodesPerEmail(db) },
    user: {
      // Off by default. Without a password, Better Auth asks for a sign-in less than a day old.
      deleteUser: {
        enabled: true,
        // Sessions and accounts go with the user (cascade). This table has only the email.
        async afterDelete(user) {
          await db
            .delete(schema.signInCodeSends)
            .where(eq(schema.signInCodeSends.email, user.email));
        },
      },
    },
    plugins: [
      // Defaults: 6 digits, 5 minutes, 3 tries. Signing in with a code creates the account.
      emailOTP({
        storeOTP: 'hashed',
        async sendVerificationOTP({ email, otp, type }) {
          // Only sign-in is built; there are no passwords to reset.
          if (type !== 'sign-in') return;
          // Anyone can sign in. AdminGuard still keeps /api/admin to ADMIN_EMAILS (ADR 0004).
          await emailSender.sendSignInCode(email, otp);
        },
      }),
    ],
  });
}

export type Auth = ReturnType<typeof createAuth>;
