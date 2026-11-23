# 6. Host on a shared VPS behind its existing Caddy

- **Status:** accepted
- **Date:** 2026-11-23

## Context

The site needs somewhere to run the API, the public web app and the admin. Traffic is close to
zero at launch. A small Lightsail VPS already runs another low-traffic site I run, with Caddy
installed on the box serving its domains over HTTPS.

## Decision

Run EBN on the same VPS:

- The API and the web app run as Docker containers with Docker Compose, listening only on
  `127.0.0.1` ports.
- The box's Caddy serves EBN's domains, with EBN's site blocks added to its Caddyfile on the box.
- The admin is static files, served by Caddy straight from a folder. It needs no container.

Postgres is on Supabase, not on the box, so the database takes none of the box's RAM.

## Consequences

- No extra hosting cost, and one box to look after.
- Caddy handles HTTPS certificates for both sites.
- Both sites share the box's RAM and CPU: a spike or a crash in one can affect the other.
  Memory limits on the containers reduce this.
- One box is a single point of failure for both sites.

## When this stops being right

When the box runs short of RAM or CPU, or one site needs to be up while the other is down for
maintenance. The API and web app are plain Docker images configured by environment variables,
so they can move to any container host (a bigger box, Cloud Run, Fly, ECS) without code
changes. Serverless functions such as Lambda would need an adapter around the Nest app.
