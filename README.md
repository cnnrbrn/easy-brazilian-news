# Easy Brazilian News

[![CI](https://github.com/cnnrbrn/easy-brazilian-news/actions/workflows/ci.yml/badge.svg)](https://github.com/cnnrbrn/easy-brazilian-news/actions/workflows/ci.yml)

Short Brazilian news episodes for English speakers learning Portuguese. An episode is a YouTube video with a
word-timed transcript that follows along as it plays.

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
```

Check it is up:

```bash
curl localhost:3000/health/live             # {"status":"ok"}
curl localhost:3000/health/ready            # {"status":"ok","database":"up"}
```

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
apps/api        Nest API - admin endpoints, render bundle, health
apps/admin      Admin SPA - Vite + React + TanStack Router + Tailwind
apps/wireframe  Throwaway clickable prototype of the public site, for testing with learners,
                live at wireframe.easybraziliannews.com
docs/adr        Architecture decision records
docs/design     Design of the public site: brief, research, flows, testing, visual direction,
                accessibility
```

Postgres is published on **5433**, not 5432, because 5432 is usually already taken.
