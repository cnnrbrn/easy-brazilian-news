# 8. Serve YouTube thumbnails from our own domain

- **Status:** accepted
- **Date:** 2026-11-30

## Context

The site's covers should show each episode's YouTube thumbnail. YouTube serves it from
`i.ytimg.com`. Loading it from there sends every visitor's IP address to Google on page load.

The Privacy page promises that nothing loads from YouTube until the visitor presses Play. In the EU,
an IP address is personal data: in 2022 a German court fined a site for loading Google Fonts from
Google's servers without consent, for the same reason.

## Decision

The web app serves the thumbnail at `/youtube-thumbnail/<video id>.jpg`, from a server route. The
route fetches the image from YouTube and passes it on with a long browser cache header. Visitors
only ever talk to our domain.

The copy saved in our database ([ADR 0007](0007-store-thumbnails-in-postgres.md)) isn't used: the
image on YouTube is the one viewers actually see, and the API stays private.

## Consequences

- The Privacy page stays true, with no consent banner for images.
- Each first view of a thumbnail goes through our server. Browsers cache it after that.
- If YouTube is down or the video is removed, the route fails and the site shows the HTML cover.

## When this stops being right

Traffic big enough that thumbnails show up in the server's load. Then put a CDN in front of the
route, which caches the images for everyone.
