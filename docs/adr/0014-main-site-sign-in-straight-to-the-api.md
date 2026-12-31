# 14. Send the main site's sign-in straight to the API

- **Status:** accepted
- **Date:** 2026-12-19

## Context

Learners sign in on easybraziliannews.com, the admin on admin.easybraziliannews.com. Better Auth
runs in the API, under `/api/auth`. On the admin domain, Caddy sends `/api/*` to the API. On the
main domain, Caddy sends everything to the web app. A session cookie goes back only to the domain
that set it.

The options:

1. A Caddy rule on the main domain sending `/api/auth/*` to the API.
2. A pass-on route in the web app, like the PDF at `/episodes/<slug>/pdf`.
3. One cookie on `.easybraziliannews.com`, shared by both domains.

## Decision

Option 1. Caddy sends easybraziliannews.com/api/auth/* to the API, and the main domain is in
`TRUSTED_ORIGINS`, so Better Auth accepts its requests. In development, the web app's dev server
does the same with Nitro's `devProxy`.

A pass-on route is code to keep, and the API would see the web container's address for every
learner, so the sign-in rate limit would count them all as one. A shared cookie would send every
learner's session to the admin site.

## Consequences

- Each domain has its own session: signing in on one doesn't sign you in on the other.
- The rule lives in the Caddyfile on the box, not in the repo
  ([ADR 0006](0006-host-on-a-shared-vps.md)), so it's a manual server change.
- `BETTER_AUTH_URL` stays the admin domain. Emailed codes don't use it, but "Continue with
  Google" builds its callback address from it, so that PR needs its own answer.
- In development, Vite's `server.proxy` doesn't work in the web app: Nitro answers every page
  request before the proxy runs.

## When this stops being right

When the main site's browser code calls more of the API, such as glosses and explanations. Then
send all of `/api` to the API instead of adding a rule per feature.

**2026-12-29:** glosses and explanations are built and didn't need this. The browser calls server
functions in the web app, which pass the reader's cookie and IP address on to the API.
