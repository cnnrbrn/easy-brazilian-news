# Accessibility plan

Date: 2026-11-18

The target is WCAG 2.2 AA (`01-brief.md`). This lists what the design already does, and what
`apps/web` has to do on top. Numbers in brackets are WCAG success criteria.

## Contrast

- Every text pair in `07-visual-direction.md` passes AA in both themes.
- The spoken word is a marker box, not only a colour, so it shows in greyscale (1.4.1). On
  white it gets a gold bottom edge to reach 3:1 (1.4.11).
- **To fix: form field borders.** The light border, #C9CFDC, is 1.56:1 on white, and the dark
  one, #3A4870, is 1.86:1 on the dark sheet. Field outlines need 3:1 (1.4.11). Neither is a
  token, which is why no check caught them. New tokens:

| Token                | Value   | Contrast                                      |
| -------------------- | ------- | --------------------------------------------- |
| `--color-field`      | #808A9E | 3.47 on white, 3.21 on the surface            |
| `--color-dark-field` | #6B7894 | 3.77 on the dark surface, 4.07 on the dark bg |

- To check when built: the dark Account toggle (a navy knob on a light green track).

## Keyboard

- **The transcript is one Tab stop.** Inside it, Left and Right move word by word, Enter does
  what a tap does, and Escape clears the selection. So Enter on a word translates it, and Enter
  again removes the translation. Without this, a keyboard user can't translate anything: the
  words are plain text. How the keyboard selects a phrase is still to decide.
- Player bar and video: real buttons with names, such as "Pause" and "Speed 1×. Change speed".
  YouTube's player keeps its own keys. "Show video" moves focus to the video, not only the
  scroll.
- Sheets and pop-ups: a native `<dialog>`, as in the prototype. Focus moves in, Escape closes
  it, the page behind can't be reached, and focus goes back to the word or button that opened
  it. The explanation drawer is the exception: it isn't modal, so the reader can tap another
  word or scroll while it's open.
- Login: labelled fields. The code field has `autocomplete="one-time-code"` and
  `inputmode="numeric"`, so phones offer the code from the email. It's one `<input>` behind six
  drawn boxes, so a screen reader hears one field, not six. Errors are read out
  (`role="alert"`) and tied to their field with `aria-describedby`. "Use a different email"
  puts focus back in the email field, not at the top of the page.
- "Download PDF" is a real button, with "Free with an account" in its description.

## Focus

- A visible ring on everything that takes focus: 2px, 2px from the element, in the text colour
  (navy on light, #E8ECF5 on dark), so it's over 13:1 on every background.
- The pinned player bar never hides what has focus (2.4.11): the page gets a top scroll padding
  the height of the bar. The explanation drawer isn't modal, so it can cover something that has
  focus, but Escape closes it without moving focus, which 2.4.11 allows.

## Screen readers

- **Language.** `lang="pt-BR"` on the transcript, the story titles and the Portuguese in the
  explanation; English for the rest (3.1.2). Without it, an English voice reads the Portuguese.
- Headings: the episode title, then "Transcript", then one per story, linked from the summary.
- The gloss above a word is hidden from screen readers; the explanation says the same thing. On
  desktop the explanation panel is announced when it changes; on a phone it's a dialog that
  takes focus.
- The moving spoken-word highlight isn't announced. It changes several times a second.
- The message above a word, for a failed translation or the limit, uses `role="alert"`. The
  explanation's messages are read out by the panel or drawer they're in (`aria-live="polite"`).
- Toasts use `role="status"`; form errors use `role="alert"` and are linked to their field.

## Touch and pointer

- A phrase needs a drag: with a mouse, or on a phone, hold the first word and slide to the last.
  2.5.7 asks for a way to do it without dragging. Two taps was that way, until glosses stayed on
  the page (`06-testing.md`). Still to decide: another way.
- Buttons are at least 44 by 44 px. Transcript words are inline text, which 2.5.8 exempts, and
  the 36 px line height leaves room to tap.

## Video and audio

- The video draws the transcript into every frame in time with the voice, and the page has the
  full transcript.
- A caption file goes to YouTube too, built from the word timings ElevenLabs already returns, so
  viewers can turn captions on, resize them and have them read out.
- The voice is AI, and the page says so.
- Speed: 1×, 0.75× and 0.5×.
- With reduced motion on, scrolling to a story or back to the video jumps instead of gliding.

## PDF

- Real text with tagged headings and its language set, so it reads in a screen reader. Not
  designed yet; the renderer only makes the MP4 so far.

## How it's checked

- axe-core on every page in the Playwright tests, in CI.
- The contrast pairs checked by a script against the tokens, so a changed token fails the build.
- By hand before launch: every flow in `05-flows.md` with the keyboard only, VoiceOver on an
  iPhone, NVDA on Windows, and 400% zoom at 320 px wide (1.4.10).

## Open question

- The transcript's keyboard model. Arrow keys inside a paragraph could get in the way of reading
  it with a screen reader. Try it with NVDA and VoiceOver before building it for good.
