# Testing the wireframes

Date: 2026-11-14

A usability test of the clickable prototype at https://wireframe-v1.easybraziliannews.com, before
any visual design. The tasks follow the flows in `05-flows.md`.

## What we want to learn

1. Do learners notice the highlighted word, and can they follow the transcript while it plays?
2. Do they find out how to translate a word, and a phrase, without being told?
3. On a phone, with the video pinned and the bottom sheet open, can they still see what they
   tapped? Only about 150 px of transcript is left, depending on the phone.
4. When they're asked to log in for more translations or the PDF, do they log in or give up?
   Can they log in with a code without getting stuck?
5. Do they understand the daily limit message, and what to do next?
6. Can they find older episodes, and the feedback form?

## Who

- 3-5 intermediate learners of Brazilian Portuguese whose first language is English.
- At least 3 on their own phone, since most learners arrive from YouTube on a phone.
- Not friends who know the project.

## How each session runs

- 30 minutes, on a video call or in person.
- Phone testers join Google Meet or Zoom on their phone and share the phone's screen. If that
  doesn't work, they use dev tools' device mode on a computer instead. Note it in the findings,
  since a mouse can't test touch selection or the real screen height.
- The prototype saves its state in the browser. If the device has opened it before, such as
  your laptop in person, press "Reset" in the footer first. It clears the login, the daily
  limits and any accounts.
- Read the tasks out one at a time. Don't name buttons or explain the screen.
- Ask them to think aloud. When they get stuck, ask "What do you expect to happen?" and wait.
- After each task, ask: "How easy was that, from 1 (very hard) to 7 (very easy)?"
- Take notes in the findings table below, or record the session if they agree.

Say at the start:

> This is an early sketch, so it's grey boxes and the video is fake. We're testing the design,
> not you. There are no wrong answers, and you can't break anything.

## Tasks

Send the tester this link to start: https://wireframe-v1.easybraziliannews.com/episodes/2026-11-12

1. **Follow along.** "You found this video on YouTube and clicked the link in its description.
   Play it and follow along for a bit."
   - Watch: do they notice the highlighted word? On a phone, do they scroll the transcript
     under the pinned video?
2. **Jump to a story.** "You only care about the story about turtles. Go to it."
   - Watch: do they use the story links under the summary, or scroll?
3. **One word.** "You don't know the word 'areia'. Find out what it means."
   - Watch: do they tap the word? Do they see the gloss above it, and the panel or bottom
     sheet with the translation in context?
4. **A phrase.** "Find out what 'havia anos' means as a whole."
   - It's in the first sentence of the turtles story.
   - Watch: do they select both words? On a phone, can they still see the phrase once the
     bottom sheet opens?
5. **Hear it again.** "Listen to that part again."
   - Watch: do they find "Play from here"?
6. **Keep going.** "Find out what a few more words or sentences mean."
   - Logged out, they get 5 context translations a day, and tasks 3 and 4 used 2. The limit
     message shows within 3-4 more taps.
   - Watch: do they understand the message, and do they log in or give up? If they log in,
     they're asked "Want an email when a new episode is out?" Do they read it and answer?
   - Then ask them to press "Reset" in the footer, so task 7 starts logged out with no
     account. Reset takes them to the home page, so send them the episode link again.
7. **The PDF.** "You'd like a copy of this episode to print. Get one."
   - Logging in: any 6-digit code works, except 000000, which shows the wrong-code message.
   - Watch: is it clear the PDF is free but needs an account? After signing up they're asked
     "Want an email when a new episode is out?" Do they read it and answer, or rush past it to
     the PDF?
8. **Older episodes.** "Find an episode from last month."
   - The way there: the logo, then "Older episodes" on the home page.
   - Watch: how long it takes them to find it.
9. **Feedback.** "You'd like to tell the person who made this site something. Do it."
   - Watch: do they find "Send feedback" in the footer?

## After the tasks

- "What was the hardest part?"
- "What do you use now to practise listening to Portuguese? How does this compare?"
- "What did you expect to find that wasn't there?"
- "Would you make a free account for the PDF and more translations?"

## Found before testing

Our own review of the prototype, fixed before any tester saw it, so their time goes on problems we can't see ourselves.

| #   | Where   | What was wrong                                                       | Change                                                                 |
| --- | ------- | -------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| 1   | Desktop | An empty column beside the video                                     | The summary and story links moved into it                              |
| 2   | Desktop | The explanation panel was blank until a word was clicked             | It says "Click a word, or select a phrase, to see what it means here." |
| 3   | Desktop | A Close button on a panel that hides nothing                         | Removed on desktop; kept on the phone and tablet bottom sheet          |
| 4   | Phone   | "Download PDF" and "Free with an account" crowded beside the heading | On phones, a full-width button under the instruction line              |

## Findings

One row per problem. "Testers" counts how many hit it, such as 1/3. Severity: high blocks the
task, medium slows it down, low is a small annoyance.

Tested 2026-11-15 to 2026-11-17 with 3 testers. Changes 1-5 are drawn in Paper, on the "After testing" artboards. The prototype doesn't have them yet.

| #   | Task  | What happened                                                                              | Testers | Severity | Change                                                                                                                  |
| --- | ----- | ------------------------------------------------------------------------------------------ | ------- | -------- | ----------------------------------------------------------------------------------------------------------------------- |
| 1   | 3, 4  | Phone: with the video pinned and the bottom sheet open, very little transcript was left    | 1/3     | High     | The video isn't pinned: it scrolls away, and a slim player bar (pause, time, speed, show video) pins at the top         |
| 2   | 1     | Phone: wanted a way to unpin the video once pinned                                         | 1/3     | Medium   | The same change as finding 1: nothing to unpin                                                                          |
| 3   | 4     | Phone: the browser's own copy and translate menus got in the way when selecting            | 1/3     | High     | No dragging: tap a word, then a later word in the same sentence to make a phrase; `translate="no"` on the transcript    |
| 4   | 1     | Desktop: the small video beside the transcript repeats what the transcript already shows   | 1/3     | Medium   | The player bar from finding 1, in the right column instead of the small video                                           |
| 5   | 7     | Desktop: the "Download PDF" link wasn't obvious                                            | 2/3     | Medium   | An outlined button with the download icon, as on phones                                                                 |
| 6   | All   | The "Get an email when a new episode is out" block on every page took up space for nothing | 1/3     | Low      | Proposed: keep it on Home; on the episode page, show it only to people who aren't subscribed                            |
| 7   | 2     | Didn't know the Portuguese for "turtles", so couldn't find the story                       | 1/3     | Low      | The task tested their Portuguese, not the design. When testing the live site: name the story in Portuguese or by number |
| 8   | 1     | It felt odd with no audio                                                                  | 2/3     | Low      | A limit of the prototype. The live site plays the real video                                                            |
| 9   | After | Asked to save the words and phrases they look up, and practise them with spaced repetition | 2/3     | -        | None now. Already planned after the MVP; this is evidence for it                                                        |
| 10  | After | Asked for search by topic                                                                  | 1/3     | -        | None now. Little use at two episodes a week; topic tags once there are a few dozen episodes                             |

## What changed because of the test

Each change and the findings behind it, with the tested version first and the changed one second.

**The video isn't pinned on phones (findings 1, 2).** The transcript already highlights the spoken word, so the video doesn't need to stay on screen. It also can't shrink: YouTube's embedded player must be at least 200×200 px, and the phone video is about 220 px tall. A player bar pins instead, leaving about 60% more transcript above the sheet.

![Phone with a phrase selected while playing: the pinned video, then the player bar](images/testing-phone-video-not-pinned.png)

**A phrase is two taps (finding 3).** One tap still translates a word; a tap on a later word in the same sentence makes the phrase. The sheet says "Part of a phrase? Tap its last word."

![Phone after the first tap, with the sheet asking for the phrase's last word](images/testing-phrase-two-taps.png)

Changed 2026-12-27, before the live site had phrases: on phones, hold the first word and slide to the last. Glosses now stay on the page, so a second tap has to mean a second word, not the end of a phrase. The phone's own text selection is turned off in the transcript, so its copy and translate menus don't open.

**A player bar on desktop (finding 4).** The same bar in the right column, so the explanation panel moves up. The small video was also 184 px tall, under YouTube's minimum.

![The desktop right column while playing: the small video, then the player bar](images/testing-desktop-player-bar.png)

**An outlined PDF button on desktop (finding 5).**

![The transcript heading: the PDF link, then the outlined button](images/testing-pdf-button.png)

The tested and changed screens are in Paper, on the Wireframe page; the changed ones are in the "After testing" row.

Both prototypes are live: the tested version at https://wireframe-v1.easybraziliannews.com, and the changed version at https://wireframe.easybraziliannews.com.

Open question for `apps/web`: a player bar controls a video that has scrolled off screen. Check that against YouTube's developer policies before building it.
