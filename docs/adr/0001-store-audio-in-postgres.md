# 1. Store episode audio in Postgres as `bytea`

- **Status:** accepted
- **Date:** 2026-09-14

## Context

One MP3 per episode, ~5 MB, about two a week, about 500 MB a year. It is read once by the
render CLI and by nothing else; the public site plays the YouTube video.

Object storage is the conventional answer, but it adds a managed service,
bucket policy, signed URLs, etc.

## Decision

Store it in `episodes.audio_data` as `bytea`, returned inline in the renderer's `GET /api/render/episodes/:id` response.

## Consequences

- Backups cover the audio for free; an episode is atomic.
- Every read must select columns explicitly - a `SELECT *` on the list endpoint would pull
  megabytes per row for nothing.
- No CDN or range requests. Nothing streams it, so this costs nothing today.

## When this stops being right

Total audio past ~10 GB, backups getting slow, audio served to end users directly, or volume
that stops being limited by how fast a human writes scripts.

The way out is expand/contract: add `audio_url`, write new audio to object storage, backfill,
drop `audio_data`.
