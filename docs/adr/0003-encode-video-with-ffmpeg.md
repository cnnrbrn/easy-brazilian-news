# 3. Encode the video with ffmpeg, not MoviePy

- **Status:** accepted
- **Date:** 2026-11-07

## Context

The renderer draws each frame with Pillow and needs to turn the frames and the audio into an MP4.
The old renderer used MoviePy for this, which calls ffmpeg underneath.

MoviePy 2.2.1, its latest release (2025), requires Pillow below 12. The renderer uses Pillow 13.
The renderer only needs one thing from MoviePy: passing frames and audio to ffmpeg.

## Decision

Pipe the raw frames straight into ffmpeg from Python with `subprocess`, and drop MoviePy.
ffmpeg is installed in the renderer's Docker image.

## Consequences

- One fewer dependency, and Pillow can stay current.
- About 20 lines of our own code to build the ffmpeg command and handle its errors.
- No MoviePy effects, such as transitions or compositing. Nothing uses them.

## When this stops being right

The video needs effects that would mean writing a lot of ffmpeg filters by hand, such as animated
transitions or layered clips.

The way out is MoviePy, or another library, inside `encode`. The frame drawing does not change.
