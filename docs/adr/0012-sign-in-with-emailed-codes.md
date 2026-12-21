# 12. Sign in with an emailed code, not a password

- **Status:** accepted
- **Date:** 2026-11-21 (written 2026-12-17, after the fact)

## Context

The admin signs in now, and learners will sign in to download PDFs and use glosses and
explanations. The usual choices are email and password, a magic link, or a one-time code.

Passwords bring a hash to store, a reset page, and passwords people reuse from other sites, so a
leak elsewhere can open their account here.

Magic links sign in whatever opens them: often the email app's own browser on an iPhone, or a
phone when the learner asked on a laptop. Some company email scanners also open every link to
check it, which can use a single-use link up before the person clicks.

## Decision

Better Auth's `emailOTP` plugin: enter an email, get a 6-digit code, type it in. Signing in with a
code creates the account, so there's no separate sign-up. Codes last 5 minutes, allow 3 tries, and
are stored hashed. Resend sends them; in development they're printed in the log.

Until learner accounts are built, codes go only to emails on `ADMIN_EMAILS`
([ADR 0004](0004-admin-by-email-allowlist.md)). The reply is the same for any email, so it doesn't
show who is an admin.

**2026-12-19:** codes now go to any email, so learners can sign in. `AdminGuard` still checks
`ADMIN_EMAILS` on every `/api/admin` route, so a learner's session gets a 403 there.

## Consequences

- No passwords to store, leak or reset.
- One form for signing in and signing up.
- Every sign-in sends an email, so it depends on Resend and its sending limits.
- Better Auth allows 3 codes sent and 3 codes checked a minute per IP, in production only. The
  login page locks "Resend code" for 60 seconds to match, and shows its own "wait a minute"
  message when either limit is hit.
- **2026-12-21:** codes are also limited to 5 an hour for each email, whatever the IP
  ([ADR 0015](0015-limit-sign-in-codes-per-email.md)).
- Signing in takes a trip to the inbox each time the session ends.

## When this stops being right

Learners who find the inbox trip too slow. "Continue with Google" is already designed as the
second way in, and Better Auth adds it as a social provider on the same accounts.
