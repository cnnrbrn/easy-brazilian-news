# 5. Play episodes with YouTube's IFrame API, not video.js

- **Status:** accepted
- **Date:** 2026-11-22

## Context

Episodes are hosted on YouTube. The transcript has to follow the video: highlight the spoken
word, and jump the video to a word when it's clicked. That needs the current time and a way
to seek.

Real Spanish Stories does this with video.js and the `videojs-youtube` plugin. The plugin
drives YouTube's IFrame Player API underneath, and loads with the page.

## Decision

Use YouTube's IFrame Player API directly. The page shows the episode cover with a Play button,
and only loads the API after the click, on `youtube-nocookie.com`. The player exposes
`seekTo` and reports the time about 4 times a second while playing.

## Consequences

- No video.js: about 200 KB less, and one less library to keep up to date.
- Readers who never press Play load no YouTube script and get no YouTube cookies.
- YouTube has no time event, so the time is read every 250 ms while the video plays.
- The player uses YouTube's own controls, not a custom skin.

## When this stops being right

Videos hosted somewhere other than YouTube, such as our own MP4 files. Then a native `<video>`
element, or video.js for several sources, makes sense.
