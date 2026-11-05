# 2. Render videos on a local machine

- **Status:** accepted
- **Date:** 2026-11-05

## Context

Rendering with MoviePy is CPU and memory heavy, and runs about twice a week. The result is an
MP4 that a person uploads to YouTube by hand.

Rendering on a server is the conventional answer, but it needs a bigger host or a separate
worker, a queue, and object storage to pass the file around, etc. 

## Decision

Run the renderer as a Python script on a local machine. It fetches the episode from the API,
writes an MP4 locally and reports the result back to the API.

## Consequences

- Hosting stays small and cheap, because nothing live renders video.
- No Redis, BullMQ or S3 to run.
- Rendering needs a machine with Python and ffmpeg set up, and it uses that machine while it runs.
- Only someone with that setup and `RENDER_TOKEN` can render an episode.

## When this stops being right

More episodes than one person can render by hand, someone without the local setup needs to
publish, or YouTube uploads become automatic so a human is no longer in the loop.

The way out is a queue consumer on a worker host. `render(words, audio_bytes) -> mp4_bytes` knows
nothing about how it is called, so the consumer is another thin wrapper around it, using the same
API endpoints as the script.
