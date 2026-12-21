# 15. Limit sign-in codes per email, not only per IP

- **Status:** accepted
- **Date:** 2026-12-21

## Context

Better Auth limits sign-in codes only per IP: 3 sent and 3 checked a minute
([ADR 0012](0012-sign-in-with-emailed-codes.md)). Each IP gets its own limit, so with 1,000
rented IPs a script gets about 3,000 guesses a minute at a 6-digit code. It would guess the
admin's code in about 5 hours on average, and `AdminGuard` only checks the email
([ADR 0004](0004-admin-by-email-allowlist.md)). The same script could flood one inbox.

Better Auth can't count by email: every limit is keyed by IP and path.

## Decision

A Better Auth `before` hook on `/email-otp/send-verification-otp` allows 5 codes an hour for each
email, whatever the IP. The 6th answers 429 with the error code `TOO_MANY_CODES_FOR_EMAIL` (in
`@ebn/contracts`), and the login page says to try again in an hour.

Each code sent adds a row to `sign_in_code_sends`. `verifications` can't be counted, because
Better Auth keeps one row per email and deletes it when it sends a new code. Each time a code is
asked for, the hook deletes every row older than an hour. A refused request adds no row;
otherwise asking every minute would keep an email locked for good.

Rejected:

- **Cloudflare Turnstile** on the send route. Captcha solving services charge $1 to $3 per 1,000,
  so it raises the cost of guessing but doesn't cap it, and sign-in would depend on Cloudflare.
- **A counter per email that resets each hour.** It allows 5 codes at 10:59 and 5 more at 11:01.
  One row per code gives an hour that moves with the clock.

## Consequences

- Guessing one account's code takes about 7 years on average (15 guesses an hour).
- Anyone who knows an email can lock it out for an hour by asking for 5 codes, the admin's
  included. Accepted: an hour's wait is better than a taken-over account.
- Plus addresses (`ana+1@gmail.com`) reach the same inbox but count separately, so they get round
  the flood limit. Each is its own account, so they don't help guessing.
- Two requests at the same moment can both pass the count: one extra code at most.
- The hook runs in every environment, unlike Better Auth's limit, so it also applies locally.
- It doesn't stop a script sending codes to many different emails and using up the Resend quota.

## When this stops being right

Real learners hitting the limit, or scripts using up the Resend quota with many emails. Turnstile
is the next step for the second.
