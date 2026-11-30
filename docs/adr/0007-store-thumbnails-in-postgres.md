# 7. Store YouTube thumbnails in Postgres as `bytea`

- **Status:** accepted
- **Date:** 2026-11-30

## Context

Each episode gets one YouTube thumbnail: a 1280x720 PNG with a background colour, a line drawing,
the main story's title in English and the date. The admin generates three candidates with OpenAI's
image API and picks one. One PNG is a few hundred KB, about two a week.

Only the render CLI and the admin read it: the renderer to upload it with the video, the admin to
show the saved one. Visitors see it on YouTube and on the site through YouTube, never from our API.

## Decision

- Store the chosen thumbnail in `episodes.thumbnail_image` as `bytea`, returned in the renderer's
  `GET /api/render/episodes/:id` response, like the audio
  ([ADR 0001](0001-store-audio-in-postgres.md)).
- Don't store the candidates. The generate endpoint returns them to the admin, and the admin sends
  back the one it picks, as with the LLM drafts.

## Consequences

- Same benefits as the audio: backups include it, and an episode is one row.
- List queries must not select `thumbnail_image`, as with `audio_data`.

## When this stops being right

The site serving the image itself instead of YouTube's copy. Then every visitor loads it, which
needs object storage and a CDN: add `thumbnail_url`, move the files, backfill, drop
`thumbnail_image`.
