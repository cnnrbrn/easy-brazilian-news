# Design brief: public site

Date: 2026-11-07

## Background

This follows Real Spanish Stories (realspanishstories.com), an earlier Spanish learning site, still live but paused for new content: history stories at four levels, voiced by an Argentinian Spanish teacher. Weekly news was added later to bring in users. After a few Reddit posts, the first news episode gained about 50 YouTube subscribers, then new subscribers quickly fell to zero.

Three lessons shaped this site. The full list is in `02-real-spanish-stories-lessons.md`.

- Spanish learner content is saturated. Brazilian Portuguese has a gap.
- A real voice needs another person for every episode. An AI voice, with word timings from the same call, means this site can change and test things quickly without anyone else.
- A few Reddit posts bring a spike, not regular viewers.

The episode page starts from the Real Spanish Stories layout, for example https://realspanishstories.com/easy-spanish-news/2026-08-19: video, summary, then the transcript with click-to-translate, and a PDF behind a login. This site keeps what worked there and fixes what didn't.

## Problem

Intermediate learners of Brazilian Portuguese have little to watch between textbook dialogues and real news. Real news is too fast and too idiomatic to follow, and most learner content is street interviews or made-up conversations, not what is happening in Brazil now. Spanish learners have many slowed-down news options, such as News in Slow Spanish; Brazilian Portuguese learners have only a few.

## Who it's for

- Intermediate learners of Brazilian Portuguese whose first language is English.
- They know the basics but can't follow native-speed news yet.
- They land straight on an episode page, from a YouTube link or a Google search, so that page has to make sense on its own.

## The job

Understand an episode of a few short news items from Brazil by listening, optionally following the text while it's read aloud.

## Goals

1. Make each episode easy to follow: the spoken word is highlighted in the video and in the transcript below it, and any word or phrase can be translated in context.
2. Offer each episode's PDF, and more translations, to learners with a free account, so sign-ups show who wants more than the free video. The PDF is the transcript, generated automatically like the video.
3. Measure demand. AI-generated audio means no one else is needed, so the MVP can publish two episodes a week and change things quickly. If there is interest, a real voice replaces the AI one, and the feedback shows which features to build next.

## Tone

Grown-up, like the news it covers. Not cartoony or cute like Duolingo.

Honest: the page says the voice is AI-generated.

## Scope

MVP:

- The home page with the latest episode, and the episode list.
- The episode page with the video and a transcript that highlights along with it.
- Click a word or select a phrase for its translation (gloss) above it and its context translation in the side panel, a bottom sheet on phone and tablet. "Play from here" in the panel jumps the video to that point.
- Daily limits: glosses 10 logged out, 100 logged in; context translations 3 logged out, 30 logged in. (Changed 2026-12-27: 20 and 5 logged out were the first plan.) A per-minute rate limit on both, to stop bots: not built yet.
- Free accounts: Google or an emailed code, no passwords.
- The PDFs.
- An email when a new episode is out, for learners who opt in.
- Light and dark themes that follow the device setting.
- A "Send feedback" link on every page.

Left out: saved progress, flashcards and comments.

## Constraints

The admin and video pipeline were built first, to prove a watchable video could be made from a text-to-speech script. They are a simpler rewrite of the Real Spanish Stories pipeline.

The public site is designed around what they produce:

- Word timings come from the generated audio, so the transcript can highlight word by word.
- The video is 1920x1080 with the transcript drawn into it, and is hosted on YouTube.
- Episodes come from the API, and the words shown on each video screen are set by hand in the admin.
- Pages render on the server, with TanStack Start, so Google can index the transcripts and the first load shows real content, not a skeleton.
- Glosses and context translations come from outside services, so each is cached, and a failure says exactly what failed.

Accessibility: WCAG 2.2 AA.

## How success is measured

Real Spanish Stories had too little traffic to compare against, so the first 3 months of this site set the baseline. Targets come after that.

| Measure                           | Where it comes from                                     |
| --------------------------------- | ------------------------------------------------------- |
| Visitors who press play           | Embedded views in YouTube Studio, against site visitors |
| Plays watched to the end          | Audience retention in YouTube Studio                    |
| Visitors who create an account    | Sign-ups in the database                                |
| Visitors who return within a week | Umami (approximate, since it uses no cookies)           |

The numbers can't answer three questions:

1. Is the level right?
2. Is the AI voice good enough for now, or is it holding people back?
3. What would bring them back, and which feature should come next?

Where the answers come from:

- A Brazilian Portuguese teacher we know shares the site with their students and collects feedback.
- A post on r/Portuguese and/or similar asking learners to try an episode.
- A "Send feedback" link on every page, instead of a welcome email or survey, so learners only get the emails they asked for.
- Test sessions before and after launch, with learners found through the teacher and Reddit.

## Assumptions to test

- Learners watch on a phone more than on a desktop.
- They want the transcript on the page, not only in the video.
- AI audio sounds natural enough that people keep watching.
- The translation limits are high enough not to annoy, and more translations and the PDF are reasons to sign up.

This list grows as research and testing turn up new assumptions.
