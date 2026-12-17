# 11. Keep the script prompts in the database, not the repo

- **Status:** accepted
- **Date:** 2026-12-12 (written 2026-12-17, after the fact)

## Context

The repo went public on 2026-11-30. The writer and checker prompts carry the editorial line and
the list of news sites, and they change often. Editing them shouldn't need a code change and a
deploy.

## Decision

A one-row `script_prompts` table: the writer prompt, the checker prompt and the sites whose feeds
are read ([ADR 0010](0010-scripts-from-rss-feeds-with-checks-in-code.md)). They're edited on the
admin's Prompts page. A check constraint (`id = 1`) stops a second row, and saving is an upsert.

The migration creates the table empty, so no prompt text is ever committed, not even in a
migration.

## Consequences

- Prompts change from the admin, with no deploy.
- The prompts exist only in the database.
- No code review or test sees the prompts, so they can drift from the code. On 2026-12-14 the
  checker prompt still said "cut a weaker sentence" after the code started requiring the same
  number of sentences, which would fail every run. The fix: the prompts hold only tone, level
  and editorial line, and the rules the code depends on (sources, sentence count, answer
  format) are sent from the code.
- The fields can be saved empty, but a run won't start until the writer prompt, the checker
  prompt and the site list are filled in.

## When this stops being right

Wanting a history of prompt changes, or comparing two prompts on the same stories. Then keep each
saved version as its own row, with the run that used it.
