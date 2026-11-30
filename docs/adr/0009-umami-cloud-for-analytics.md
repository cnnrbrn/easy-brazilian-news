# 9. Use Umami Cloud for analytics

- **Status:** accepted
- **Date:** 2026-11-30

## Context

The brief measures whether visitors come back within a week, which needs analytics. Umami counts
visits without cookies, so no consent banner is needed.

It can run on our own server, or on Umami Cloud. The VPS is shared with other sites
([ADR 0006](0006-host-on-a-shared-vps.md)), and Umami would be one more container to run and update.

## Decision

Use Umami Cloud's free tier for now. The site loads its script from Umami's domain, on every page.

## Consequences

- Nothing to run or update, and free up to 100,000 events a month.
- Unlike the YouTube thumbnails ([ADR 0008](0008-proxy-youtube-thumbnails.md)), this sends each
  visitor's IP address to a third party. Umami doesn't store it, and the Privacy page says so.
- Ad blockers block Umami Cloud's script for some visitors, so the numbers are lower than the real
  traffic.

## When this stops being right

More than 100,000 events a month, or wanting the data on our own server. Self-hosting Umami runs the
same script from our domain, so the switch is a new script address and a data export.
