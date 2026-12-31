# User flows and sitemap

Date: 2026-11-14

How learners move through the public site, step by step. The diagrams in Paper are drawn from
this doc.

## Sitemap

- **Home:** a one-line intro, the latest episode with its stories, the 6 episodes before it, and
  an "Older episodes" button to the episode list.
- **Episode list:** every episode, newest first, grouped by month, with page links (`?page=2`),
  not infinite scroll, so Google can reach every episode and the footer stays reachable.
- **Episode:** video, summary, transcript and PDF link. Most learners land here first.
- **Login:** a page when visited directly; a pop-up on desktop or a bottom sheet on phone and
  tablet when opened from the episode page.
- **Account:** the new-episode email setting, delete account and log out.
- **Unsubscribed:** where the unsubscribe link in an email lands.
- **How it works, Terms, Privacy:** linked from the footer.
- **Not found:** for any address that doesn't exist.

On a phone, the header's Menu button opens the menu over the page.

On every page: the "Send feedback" link. On the home and episode pages: the new-episode email
block.

## 1. From YouTube or Google to following an episode

1. The learner clicks a link in a YouTube description or a Google result and lands on the
   episode page.
2. They press play. The spoken word is highlighted in the video and in the transcript.
   - On a phone, the video scrolls away with the page. After testing, the design pins a slim
     player bar at the top instead of the video (`06-testing.md`); it's not built yet.
3. They click a story in the summary to jump to its heading in the transcript.
4. They click a word or select a phrase:
   - its gloss shows right above it
   - its explanation, what it means in that sentence, opens in the side panel on desktop, or a
     bottom sheet on phone and tablet
5. "Play from here" in the panel jumps the video to that point.

Branches:

- **A daily limit is reached:** see flow 4.
- **The gloss or the explanation fails:** a message with "Try again" shows where it would have
  been: "Translation didn't load." above the word, or "The explanation didn't load." in the panel.
  The other still shows.

## 2. From the home page to an episode

1. The learner opens the home page and sees the latest episode.
2. They play it there, or click through to the episode page.
3. For older episodes, they open the episode list and click one.

## 3. Get an episode's PDF

1. Beside the Transcript heading, the learner sees "Download PDF", with "Free with an account"
   under it.
2. They click it.
   - **Logged in:** the PDF downloads, in the reader's theme. Done.
   - **Logged out:** the login opens, as a pop-up on desktop or a bottom sheet on phone and
     tablet.
3. They pick "Continue with Google", or enter their email.
4. With email, a 6-digit code arrives. They enter it.
   - **Wrong code:** "That code is wrong. 2 tries left." After the third wrong code, or once
     the code is over 5 minutes old, a "Send a new code" button replaces the boxes.
   - **No email:** the intro says to check the spam folder, and "Resend code" sends a new one.
     It's locked for 60 seconds after each code.
   - **Wrong email:** "Use a different email" goes back with the email filled in, to fix a typo.
   - **Too many codes:** after 5 codes in an hour for one email, "You've asked for too many codes
     for this email. Try again in an hour." (ADR 0015).
5. **New account only:** "Want an email when a new episode is out?" Yes / No thanks.
6. The PDF downloads, and they stay on the episode page.

## 4. A daily limit is reached

Glosses and explanations have separate limits: 10 and 3 a day logged out, 100 and 30 logged in.
Each message shows where its answer would have been.

1. The learner clicks a word or selects a phrase after using one of today's limits.
   - **Glosses, logged out:** a small bubble above the word, "Translation limit reached. Log in".
   - **Glosses, logged in:** the same bubble, "Translation limit reached. More tomorrow." A click
     anywhere hides either one.
   - **Explanations, logged out:** in the panel, "You've used today's 3 free explanations. Log in
     for 30 a day. It's free." with a Log in button.
   - **Explanations, logged in:** in the panel, "You've used today's explanations. More tomorrow."
2. Log in opens the login over the page (flow 3, steps 3-5). Then the word they clicked loads by
   itself, with the higher limit.

## 5. Get an email when a new episode is out

1. The learner clicks the email block on the home or episode page.
   - **Logged in:** they are subscribed. Done.
   - **Logged out:** they log in (flow 3, steps 3-4), then they are subscribed.
2. They can turn it off on the Account page, or with the one-click unsubscribe link in every
   email.

## 6. Send feedback

1. The learner clicks "Send feedback" on any page.
2. A short form opens. They write and send it.

## Loading states

Pages render on the server, so the first load shows real content. Only what is fetched after a
click waits:

- **Gloss:** a skeleton bar above the word.
- **Explanation:** skeleton lines in the panel or bottom sheet. The selected text and "Play from
  here" show at once.
- **Buttons that wait on the server:** disabled, saying what they are doing, such as "Sending
  code…" or "Preparing PDF…".
- **Moving between pages:** links preload on hover or touch, so a skeleton shows only if it
  takes over 1 second.

## Decided

- **Feedback form:** no login, so first-time visitors can send it. One message box, an optional
  email "if you'd like a reply", and the page address sent automatically. Against spam: a hidden
  honeypot field, a rate limit per IP, and a length limit. Cloudflare Turnstile only if spam
  gets through.
- **After logging in:** back to the page the learner came from, carried in the link
  (`/login?redirect=/episodes/...`). With no page to return to, the home page.
