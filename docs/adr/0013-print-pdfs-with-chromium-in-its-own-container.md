# 13. Make transcript PDFs by printing the site's page in Chromium, in its own container

- **Status:** accepted
- **Date:** 2026-12-19

## Context

Learners can download an episode's transcript as a PDF, in light or dark. The site already shows
the transcript with React and Tailwind, and the print page at `/episodes/:slug/print` lays it out
for A4.

A PDF library like `@react-pdf/renderer` looks like React but has its own components (`<View>`,
`<Text>`) and its own styling, with no Tailwind and no browser layout. The page would be built a
second time and the two would drift apart.

Chromium prints any page the way a browser shows it. But it's heavy: one page used 189MB, and the
API container is limited to 512MB on a VPS shared with another site
([ADR 0006](0006-host-on-a-shared-vps.md)).

## Decision

- Chromium prints the print page with Playwright's `page.pdf()`, so the PDF uses the site's own
  components, fonts and theme.
- Chromium runs in its own `browser` container, from Microsoft's Playwright image, with
  `playwright run-server`. The API has only `playwright-core` and connects over a WebSocket. The
  browser opens the page from the web container directly, not through Caddy.
- A PDF is made on its first download and kept in `episode_pdfs` as `bytea`, like the audio
  ([ADR 0001](0001-store-audio-in-postgres.md)). It's made again when the episode's `updated_at`
  changes.

## Consequences

- One layout for the screen and the PDF. The print page opens in a browser for checking.
- The test episode took 1.3 seconds and came to 2 pages, 129KB. Only the first download waits.
- The browser has its own 512MB limit, so a heavy page crashes the browser, not the API, and only
  PDF downloads fail.
- The image is 2.58GB, because it also ships Firefox and WebKit. The VPS downloads it once per
  Playwright version.
- `playwright-core` and the image must be the same version, or they refuse to connect. Both are
  pinned and change together.
- A change to the print page's design leaves every stored PDF out of date, because no episode's
  `updated_at` moves. Clear them with `DELETE FROM episode_pdfs;`.

## When this stops being right

Many PDFs being made at once. Each open page takes about 200MB, so a few at the same time would
hit the browser's limit and they would need a queue.
