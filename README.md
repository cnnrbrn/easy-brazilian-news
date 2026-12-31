# Easy Brazilian News

[![CI](https://github.com/cnnrbrn/easy-brazilian-news/actions/workflows/ci.yml/badge.svg)](https://github.com/cnnrbrn/easy-brazilian-news/actions/workflows/ci.yml)

Short news stories from Brazil in slow, clear Portuguese, for English speakers learning the language.

Each episode is made by a pipeline from a written script. An AI voice reads it aloud and returns the
timing of every word. A renderer turns that into a video that marks each word as it's spoken, and
the episode is published to YouTube and to the site, with an English summary and the full
transcript. AI can also draft the script, the summary and the YouTube thumbnail, which the admin
approves.

Live at [easybraziliannews.com](https://easybraziliannews.com).

![An episode page: the video with its thumbnail, the English summary and the stories in it](docs/images/episode-page.png)

## How an episode is made

```mermaid
flowchart LR
  A[Script: written by the admin or drafted by AI] --> B[ElevenLabs: audio and word timings]
  B --> C[Line breaks: automatic, admin can move them]
  C --> D[Renderer: video with the spoken word marked]
  A --> E[OpenAI: thumbnail]
  D --> F[YouTube]
  E --> F
  F --> G[Public site: video and transcript]
```

1. Write the script in the admin app, with a `# ` line for each story's title. Or have AI draft it
   from the week's news, with its quotes and numbers checked in code
   ([ADR 0010](docs/adr/0010-scripts-from-rss-feeds-with-checks-in-code.md)).
2. Generate the audio with ElevenLabs, which also gives the timing of every word, and play it back.
3. Check the line breaks, which are made automatically with the audio, and move any that are wrong.
4. Draft the summary, meta description, and YouTube title and description with Claude, OpenAI or
   DeepSeek, and the YouTube thumbnail with OpenAI. Nothing is saved until the admin picks or edits
   it.
5. Render the video: the renderer reads the audio and word timings from the API, draws every frame
   with the spoken word marked, and ffmpeg encodes it to an MP4 at YouTube's loudness.
6. Upload the video and thumbnail to YouTube, paste the link into the admin, and publish.

## What learners get

- A home page with the latest episode and its stories, and a list of every episode, newest first.
- Each episode's video, with the spoken word marked on screen, and the English summary and
  Portuguese transcript below it.
- A transcript that follows the video, with the spoken word highlighted as it plays.
- Click any word in the transcript to see its translation above it and an AI explanation of what it
  means there, or to play the video from that word.
- Free accounts, with an emailed code instead of a password. They unlock the PDFs and raise the
  daily limits from 10 translations and 3 explanations to 100 and 30.
- PDF transcripts, in light or dark to match the site's theme.
- No cookies unless you sign in, and nothing loaded from YouTube until Play is pressed.

## What's next

- Translate a phrase, not only a single word.
- An email when a new episode is out.

## How to run it

Needs Node (version in `.nvmrc`), pnpm and Docker.

```bash
nvm use
pnpm install

docker compose up -d                        # Postgres on localhost:5433

cp apps/api/.env.example apps/api/.env      # then add the API keys
pnpm --filter @ebn/api db:migrate

pnpm --filter @ebn/api dev                  # API on localhost:3000
pnpm --filter @ebn/admin dev                # Admin on localhost:5173
pnpm --filter @ebn/web dev                  # Public site on localhost:3001
```

Check the API is up:

```bash
curl localhost:3000/health/ready            # {"status":"ok","database":"up"}
```

Postgres is published on **5433**, not 5432, because 5432 is usually already taken.

To render an episode's video, copy `apps/renderer/.env.example` to `apps/renderer/.env` and set
`RENDER_TOKEN` to the same value as in `apps/api/.env`. Then use the episode's ID from the admin's
address bar:

```bash
pnpm render 7                               # writes renders/episode-7.mp4
```

### Commands

Run from the repo root. Each one runs in every package that defines it.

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

### Layout

```
apps/api            NestJS API: public and admin endpoints, sign-in, AI drafts, render data
apps/admin          Admin app: Vite, React, TanStack Router, Tailwind
apps/web            Public site: TanStack Start, rendered on the server
apps/renderer       Python video renderer, run locally
apps/wireframe      Clickable prototype of the public site, used to test with learners
packages/contracts  Zod schemas and types shared by the API, admin and public site
packages/tokens     Design tokens shared by the public site and the renderer
docs/adr            Architecture decision records
docs/design         Design of the public site: brief, research, flows, testing, visual direction
```

A push to `main` runs CI, then deploys the API and public site as Docker containers to a VPS, and the
admin as static files.

## Decisions

Each one records the context, the choice, its trade-offs, and when it stops being right.

- [Store episode audio in Postgres as `bytea`](docs/adr/0001-store-audio-in-postgres.md)
- [Render videos on a local machine](docs/adr/0002-render-video-locally.md)
- [Encode the video with ffmpeg, not MoviePy](docs/adr/0003-encode-video-with-ffmpeg.md)
- [Decide who is admin with an email allowlist](docs/adr/0004-admin-by-email-allowlist.md)
- [Play episodes with YouTube's IFrame API, not video.js](docs/adr/0005-youtube-iframe-api-without-video-js.md)
- [Host on a shared VPS behind its existing Caddy](docs/adr/0006-host-on-a-shared-vps.md)
- [Store YouTube thumbnails in Postgres as `bytea`](docs/adr/0007-store-thumbnails-in-postgres.md)
- [Serve YouTube thumbnails from our own domain](docs/adr/0008-proxy-youtube-thumbnails.md)
- [Use Umami Cloud for analytics](docs/adr/0009-umami-cloud-for-analytics.md)
- [Write scripts from RSS feeds and check them in code](docs/adr/0010-scripts-from-rss-feeds-with-checks-in-code.md)
- [Keep the script prompts in the database, not the repo](docs/adr/0011-script-prompts-in-the-database.md)
- [Sign in with an emailed code, not a password](docs/adr/0012-sign-in-with-emailed-codes.md)
- [Make transcript PDFs by printing the site's page in Chromium, in its own container](docs/adr/0013-print-pdfs-with-chromium-in-its-own-container.md)
- [Send the main site's sign-in straight to the API](docs/adr/0014-main-site-sign-in-straight-to-the-api.md)
- [Limit sign-in codes per email, not only per IP](docs/adr/0015-limit-sign-in-codes-per-email.md)
- [Explain a word with an AI model and the whole script, and save each answer](docs/adr/0016-explain-words-with-the-whole-script.md)

## License

The code is [MIT](LICENSE). The Easy Brazilian News name, logo and design, and the episodes
themselves (scripts, audio and video), aren't covered and may not be reused.
