# Lessons from Real Spanish Stories

Date: 2026-11-12

Real Spanish Stories is the Spanish learning site this one follows. The wireframes start from
its episode page, for example https://realspanishstories.com/easy-spanish-news/2026-08-19.
This doc lists what stays, and what changes and why. The screenshots are of the live site.

## What stays

- Video, summary, transcript, PDF, in that order. The summary lists the stories in the episode.
- The video highlights the spoken word.
- The PDF needs a free account, which gives a reason to sign up.
- Clicking a word or selecting a phrase shows its translation right above it (the gloss), and a context
  translation in a panel. The pattern came from Readlang.

## What changes

Each lesson is a problem on Real Spanish Stories, then what this site does instead.

### Product

1. **A few Reddit posts bring a spike, not regular viewers.** The first news episode gained
   about 50 YouTube subscribers, then new ones fell to zero.
   This site: two episodes a week, and an email when a new one is out, for learners who opt in.
2. **Spanish learner content is saturated.**
   This site: Brazilian Portuguese, where there is a gap.
3. **A real voice needs another person.** Each episode waited on a recording, then editing and
   fixing subtitles from the transcription, so trying a change meant another round of all that.
   This site: an AI voice, with word timings from the same call, so episodes can be changed and
   tested quickly without anyone else. If there is demand, a real voice replaces it. The page
   says the voice is AI.

### Design

4. **The page transcript copies the video's short lines, with no story headings.** The
   transcript on the page, under the video, breaks at the same points as the text in the video,
   one short line per video screen. A story's title, such as "Terremoto en Colombia.", looks
   like any other line.
   This site: the video still shows a few words per screen, but the page transcript runs as
   continuous text, with a heading per story linked from the summary.

   ![Real Spanish Stories transcript, one short line per video screen, with a gloss open](images/rss-gloss-with-line-gap.png)

5. **A dotted underline under every word is visual noise.** It shows that a word can be
   clicked, or a phrase selected, but across a whole transcript it makes the text harder to
   read.
   This site: a lighter cue that words can be clicked, tested with learners.
6. **On a phone, the context translation hides what it translates.** Clicking a word or selecting a phrase
   opens its context translation in a side panel, which slides over most of the screen and
   covers the line that was clicked.
   This site: on desktop, the context translation shows in a panel beside the transcript. On
   tablet and phone, it opens on click in a bottom sheet that covers only the lower part of the
   screen, so the clicked line stays visible.

   ![Real Spanish Stories context translation panel covering the transcript on a phone](images/rss-sidebar-context-translation-on-mobile.png)

7. **Story and news pages differ for no reason.** The title is under the video on one and above
   it on the other.
   This site: there is only news in the MVP, so one layout.
8. **The breadcrumb repeats the full, very long episode title.**
   This site: a short last crumb (e.g. the date), or none for the current page.
9. **The PDF is offered in confusing ways.** History stories have two links, "PDF (Light)" and
   "PDF (Dark)", for one file. On news, "Download PDF" asks for a login only after the click,
   in a pop-up that says "Log in" though most people clicking are new.
   This site: the PDF still needs a free account, but says so before the click: one
   "Download PDF" link beside the transcript, with "Free with an account" under it. It gives
   the PDF that matches the reader's theme.

   ![Real Spanish Stories PDF (Light) and PDF (Dark) links](images/rss-pdf-light-and-dark-link.png)

   ![Real Spanish Stories login pop-up from Download PDF](images/rss-login-modal.png)

10. **Four ways to log in or register.** A Log in pop-up, a Register pop-up and a page for
    each, with two forms and a password to pick.
    This site: one login, with Google or a 6-digit code sent by email, and no passwords. Using
    the code creates the account, so there is no separate register form.
11. **The "Skip to story" and "Auto play" toggles have no explanation.**
    This site: neither control. Each episode is one video, so there is nothing to skip to or
    play next.

### Engineering

Clicking a word or selecting a phrase makes two separate API calls: one to DeepL for the gloss, the short
translation shown above the word, and one to OpenAI or another LLM for the context translation,
which explains the phrase in its sentence and shows in the side panel.

12. **Context translations were never cached.** Every click made a new OpenAI/other LLM call,
    even for a phrase already translated.
    This site: each context translation is cached, so it is paid for once.
13. **The error message blamed the wrong thing.** When the OpenAI API key failed, the panel
    said "Translation unavailable", even though the gloss above the word had loaded.
    This site: error messages say exactly what failed.
14. **Glosses were cached by the text alone.** Once "banco" was cached as "bank", a sentence
    about a park bench showed "bank" too.
    This site: glosses and context translations are cached by their position in the episode,
    and DeepL gets the sentence as context.
