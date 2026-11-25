# Easy Brazilian News

[![CI](https://github.com/cnnrbrn/easy-brazilian-news/actions/workflows/ci.yml/badge.svg)](https://github.com/cnnrbrn/easy-brazilian-news/actions/workflows/ci.yml)

Short Brazilian news episodes for English speakers learning Portuguese. An episode is a YouTube video
that highlights each word as it is spoken, with the transcript below it.

Live at [easybraziliannews.com](https://easybraziliannews.com).

## Local setup

Needs Node (version in `.nvmrc`), pnpm and Docker.

```bash
nvm use
pnpm install

docker compose up -d                        # Postgres on localhost:5433

cp apps/api/.env.example apps/api/.env
pnpm --filter @ebn/api db:migrate

pnpm --filter @ebn/api dev
pnpm --filter @ebn/admin dev                # Admin on localhost:5173
pnpm --filter @ebn/web dev                  # Public site on localhost:3001
```

Check it is up:

```bash
curl localhost:3000/health/live             # {"status":"ok"}
curl localhost:3000/health/ready            # {"status":"ok","database":"up"}
```

Postgres is published on **5433**, not 5432, because 5432 is usually already taken.

## Commands

Run from the repo root; each one runs in every package that defines it.

| Command          | What it does                                           |
| ---------------- | ------------------------------------------------------ |
| `pnpm lint`      | ESLint                                                 |
| `pnpm typecheck` | `tsc --noEmit`                                         |
| `pnpm test`      | Vitest; needs Docker running (starts its own Postgres) |
| `pnpm build`     | Build every app                                        |

Database commands live in the API package:

| Command                              | What it does                                         |
| ------------------------------------ | ---------------------------------------------------- |
| `pnpm --filter @ebn/api db:generate` | Write a migration from changes to `src/db/schema.ts` |
| `pnpm --filter @ebn/api db:migrate`  | Apply pending migrations                             |
| `pnpm --filter @ebn/api db:studio`   | Browse the database in a browser                     |

Migrations are committed. Generate them locally, review the SQL, commit it.

## Layout

```
apps/api            Nest API - public and admin endpoints, sign-in, render bundle, health
apps/admin          Admin SPA - Vite + React + TanStack Router + Tailwind
apps/web            Public site - TanStack Start, rendered on the server
apps/renderer       Python video renderer, run locally
apps/wireframe      Throwaway clickable prototype of the public site, for testing with learners,
                    live at wireframe.easybraziliannews.com
packages/contracts  Zod schemas and types shared by the API, admin and public site
packages/tokens     Design tokens shared by the public site and the renderer
docs/adr            Architecture decision records
docs/design         Design of the public site: brief, research, flows, testing, visual direction,
                    accessibility
```

## Deployment

A push to `main` runs CI. If it passes, GitHub Actions builds the API and web images, tagged with the
commit, then on the VPS applies the migrations, starts the new containers and waits for them to be
healthy. The admin is built to static files and copied over last. See
[ADR 0006](docs/adr/0006-host-on-a-shared-vps.md).
