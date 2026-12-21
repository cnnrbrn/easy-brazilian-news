import { TOO_MANY_CODES_FOR_EMAIL_ERROR } from '@ebn/contracts';
import { APIError, createAuthMiddleware } from 'better-auth/api';
import { and, count, eq, gt, lt } from 'drizzle-orm';

import type { Database } from '../db/drizzle.module';
import { signInCodeSends } from '../db/schema';

export const CODES_PER_EMAIL_PER_HOUR = 5;
const ONE_HOUR_MS = 60 * 60 * 1000;

/**
 * Better Auth limits codes only per IP, so many IPs could flood one inbox or keep guessing one
 * account's code. This caps codes per email whatever the IP (ADR 0015).
 */
export function limitCodesPerEmail(db: Database) {
  return createAuthMiddleware(async (ctx) => {
    if (ctx.path !== '/email-otp/send-verification-otp') return;

    // Runs before Better Auth checks the body, so leave a bad one for it to reject.
    const email: unknown = ctx.body?.email;
    if (typeof email !== 'string') return;
    // Better Auth lower-cases emails too, so both spellings are one account.
    const lowerCaseEmail = email.toLowerCase();

    const anHourAgo = new Date(Date.now() - ONE_HOUR_MS);
    await db.delete(signInCodeSends).where(lt(signInCodeSends.sentAt, anHourAgo));

    const [result] = await db
      .select({ codesSent: count() })
      .from(signInCodeSends)
      .where(and(eq(signInCodeSends.email, lowerCaseEmail), gt(signInCodeSends.sentAt, anHourAgo)));
    const codesSent = result?.codesSent ?? 0;

    // A refused request adds no row, or asking every minute would keep the email locked forever.
    if (codesSent >= CODES_PER_EMAIL_PER_HOUR) {
      throw new APIError('TOO_MANY_REQUESTS', {
        code: TOO_MANY_CODES_FOR_EMAIL_ERROR,
        message: `Only ${CODES_PER_EMAIL_PER_HOUR} codes an hour for each email.`,
      });
    }

    await db.insert(signInCodeSends).values({ email: lowerCaseEmail });
  });
}
