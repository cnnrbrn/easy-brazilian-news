# 16. Explain a word with an AI model and the whole script, and save each answer

- **Status:** accepted
- **Date:** 2026-12-28

## Context

Clicking a transcript word shows a short translation from DeepL above it. Learners also need to know
what the word is doing there: who "ela" is, or that "Fazenda" is the Finance Ministry and not a
farm. That needs a language model, and the answer is often in an earlier sentence.

## Decision

- The model gets the whole script, then the sentence with the clicked word marked. It writes two
  short paragraphs: what the word means here, and the sentence in English.
- Each answer is saved in `word_explanations`, keyed by the episode and the word's place in the
  transcript, and every later reader gets the saved one.
- The prompt is in the code, unlike the script prompts
  ([ADR 0011](0011-script-prompts-in-the-database.md)). It has no editorial line to keep private,
  and the code depends on its wording: it marks the word with `[[ ]]`.

Rejected:

- **Sending only the sentence.** "Isso vai mudar" can't be explained without the sentences before
  it.
- **Keying by the sentence, like the translations.** The same sentence can be about something else in
  another episode.

## Consequences

- The first reader to click a word waits: 1.4 to 3.1 seconds in tests. Later readers don't.
- The script comes first in the prompt, so with a provider that charges less for input it has just
  seen, most of the input is cheaper after an episode's first word.
- A word's place always means the same word, because the script is locked once it has audio.
- Changing the prompt doesn't change the saved answers. Clear them with
  `DELETE FROM word_explanations;`.
- Nobody checks an explanation before a reader sees it, so some will be wrong.

## When this stops being right

Scripts too long to send for every new word, or questions that span episodes, such as "where else did
this word come up?".
