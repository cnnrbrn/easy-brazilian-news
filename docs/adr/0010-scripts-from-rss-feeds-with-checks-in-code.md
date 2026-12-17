# 10. Write scripts from RSS feeds and check them in code

- **Status:** accepted
- **Date:** 2026-12-13 (written 2026-12-17, after the fact)

## Context

Each episode is 3 short news stories at A2 to B1 level. The first version had the model search the
web, write the stories and mark them up in one go. It was slow (several minutes a run), cost about
$1 or more a run on Claude Opus, and still added numbers and facts that its sources didn't have.
A second call to the same model tended to repeat the first one's mistakes.

## Decision

A pipeline in `apps/api/src/scripts/`, with no web search:

1. Read the saved sites' RSS feeds (or pasted links). A small model picks the stories.
2. Code fetches each article and keeps only its text, with Mozilla's Readability library (the
   code behind Firefox's Reader View).
3. The writer returns, for every sentence, a quote copied from its article.
4. Code checks that each quote is in the article, and that every number and year in the
   sentence is too. Number words such as "mil e setecentos" are read, 25% rounding is allowed,
   years must match exactly.
5. A checker from a different model family fixes level and grammar, and flags only sentences
   the articles don't back at all.
6. Code adds the intro, outro, story titles and pauses.

`SCRIPT_MODELS` picks the models: `cheap` (DeepSeek writes, GLM checks) or `claude`. It's an
environment variable, so switching models means a restart. To change later: pick the models in
the admin and save the choice in the database, like the prompts.

## Consequences

- About 1 cent a story with `cheap`, against $1 or more for a web-search run.
- Facts are checked for free in code. The model's own report of its work is not trusted.
- Numbers are checked against the whole article, not only the quote, so a sentence joining two
  true facts from different lines passes. Fine for a learning site, too loose for a news site.
- The number check needs its own tests: "entre dois mil e vinte e sete e dois mil e trinta" was
  first read as one number, 31030.
- Only sites with an RSS feed can be used without pasting links.

## When this stops being right

Stories that need sources without feeds, often enough that pasting the links gets tedious. Then
bring back a search step.
