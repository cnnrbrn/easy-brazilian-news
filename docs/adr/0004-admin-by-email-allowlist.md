# 4. Decide who is admin with an email allowlist

- **Status:** accepted
- **Date:** 2026-11-21

## Context

Learners and the admin sign in the same way and share one `users` table, so having a session
does not make someone the admin. Every `/api/admin` route has to check who the user is.

There is one operator. The conventional answer is a `role` column on the user, which Better
Auth's `admin` plugin adds, along with screens and endpoints for managing roles.

## Decision

`ADMIN_EMAILS` in the environment, a comma-separated list. `AdminGuard` runs on every
`/api/admin` route: 401 without a session, 403 if the session's email is not on the list.

## Consequences

- No schema change and nothing to manage: the admin is whoever the config says.
- Adding or removing an admin is a config change and a redeploy.
- Emails are compared lower-cased, because sign-in lower-cases them. Without that,
  `Connor@...` in the config would never match.
- An empty list means nobody is admin, never everybody.

## When this stops being right

A second admin who must be added without a redeploy, or different levels of access, such as
someone who can edit scripts but not publish.

The way out: add the `admin` plugin, which adds a `role` column. Backfill `role = 'admin'` for
the emails on the list, switch the guard to check the role, then remove `ADMIN_EMAILS`.
