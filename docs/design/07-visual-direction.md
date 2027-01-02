# Visual direction

Date: 2026-11-15

Five directions, with three versions of the last one, were compared side by side before drawing
the style tile. Each shows the same episode title, transcript line with the spoken word
highlighted and a gloss, and video frame, in light and dark themes.

## Constraints

- The video renderer draws the transcript into a 1920x1080 frame with Inter SemiBold on a dark
  background, (28,27,31), with text in (211,208,204) (`apps/renderer/renderer/settings.py`). Its
  highlight colour was a placeholder from Real Spanish Stories.
- The highlight has to read on the video and on the site in both themes.
- The transcript uses Inter, to match the video.
- Every sample shows ã, õ, ç and ê, since some fonts handle Portuguese accents badly.
- WCAG 2.2 AA contrast (`01-brief.md`).
- Tone: grown-up, like news, not cartoony (`01-brief.md`).

## Rejected directions

1. **Signage.** Ink, white and a yellow marker, Newsreader headings. Clear and strong, but nothing
   about it says Brazil. Its marker was kept.
   ![Direction 1, Signage](images/direction-1-signage.png)
2. **Broadsheet.** Warm paper, green links, a pale green tint behind the word. The tint is too
   soft to follow at speaking speed.
   ![Direction 2, Broadsheet](images/direction-2-broadsheet.png)
3. **Broadcast.** All sans, cool greys, a square sky-blue block. Loud, and feels like a tech
   product rather than news.
   ![Direction 3, Broadcast](images/direction-3-broadcast.png)
4. **Quiet reader.** Warm white, the word turns orange with an underline. A weaker signal than a
   fill.
   ![Direction 4, Quiet reader](images/direction-4-quiet-reader.png)
5. **Bandeira, Archivo headings.** The flag's colours, toned down. Sans headings with these
   colours lean towards a sports channel.
   ![Direction 5, Bandeira with Archivo](images/direction-5-bandeira-archivo.png)
6. **Bandeira, Newsreader headings (5b).** Good, but in the video the word only changes colour.
   ![Direction 5b, Bandeira with Newsreader](images/direction-5b-bandeira-newsreader.png)

## Chosen: Bandeira with a marker in the video (5c)

![Direction 5c, chosen](images/direction-5c-bandeira-chosen.png)

The flag's four colours, toned down: navy does most of the work, yellow only for the spoken
word and the logo's band, green only for links and rules (covers aside). Newsreader headings,
Inter for reading, and Barlow Condensed Bold in capitals for the wordmark and cover titles.

| Token         | Light   | Dark    | Contrast (light / dark)  |
| ------------- | ------- | ------- | ------------------------ |
| Background    | #FFFFFF | #0B1530 |                          |
| Surface       | #F4F6FA | #101C3D | muted on it 5.6 / 6.7    |
| Text          | #10214A | #E8ECF5 | 15.7 / 15.2              |
| Muted         | #5A6378 | #9AA4BC | 6.0 / 7.2                |
| Green         | #00703C | #4ED18A | 6.2 / 9.3                |
| Marker        | #FFD23F | #FFD23F | text on it 10.9 / 12.5   |
| Marker edge   | #9A7300 | -       | 4.35 on white            |
| Error         | #C62828 | #FF9E8F | 5.6 / 9.1                |
| Page          | #E9EDF5 | #0B1530 | muted on it 5.1 / 7.2    |
| Card          | #FFFFFF | #182650 | muted on it 6.0 / 5.9    |
| Card line     | #D3DAE8 | #2C3B68 | 1.4 / 1.35 on the card   |
| Drawer        | #10214A | #24356B | text on it 13.3 / 9.9    |
| Drawer muted  | #B4BDD2 | #B4BDD2 | 8.3 / 6.2 on the drawer  |
| Drawer line   | #3F5088 | #3F5088 | 2.0 / 1.5 on the drawer  |
| Drawer button | #5B6C9E | #5B6C9E | 3.05 / 2.3 on the drawer |

The style tile and the design tokens are in Paper, on the Style Guide page.

The surface is a slight navy tint, or one step lighter than the background in dark mode, for the
email block and footer, so the end of the page reads as its own area. The header stays on the
background, so the covers are the only strong colour.

Page, card and card line are only for the episode page and Home on phones and tablets, where the
summary, each story and each of Home's episodes sit on a card. Desktop keeps the plain background.

The explanation drawer, also phones and tablets only, is navy in both themes, so it stands out from
the cards. Its text, green and error colours are the dark theme's.

The video moves to the dark theme's navy and text colour, so the video and the dark page look
like one surface.

### Cover colours

Episode covers sit on one of five colour fields, the same in both themes, with navy ink.

| Token       | Colour                | Navy ink on it |
| ----------- | --------------------- | -------------- |
| Cover jade  | #3DBE9A               | 6.8            |
| Cover blue  | #5B9EEB               | 5.6            |
| Cover sand  | #E8D5AE               | 10.9           |
| Cover coral | #F2967A               | 7.0            |
| Cover pink  | #F4A7C4               | 8.4            |
| Cover edge  | navy at 20% (#10214A) | -              |

![The five cover colours and the edge, from the style tile](images/cover-colours.png)

- **Colour is variety, never a category.** The drawing and title tell covers apart, so colour
  can't mean "politics" or "weather".
- **Jade replaced a warmer green.** With red-green colour blindness, the first green (#4CB876)
  and coral turned nearly the same khaki. Jade and pink turn grey, so they stay apart from coral
  and sand. Jade is also far enough from the link green that the two don't look related.
- **Pink and coral never sit side by side.** Both are warm, so the rotation keeps them apart.
- **An edge on white.** Sand is 1.44:1 on the white page, so in the light theme covers get a
  1px border in navy at 20%. It mixes with each cover's colour into a darker rim. The line
  colour #E1E5EE was tried first and was invisible at 1.26:1.

![Before and after the swap, with red-green colour blindness simulated](images/cover-colours-colour-blind-check.png)

![Home in light and dark, 15 Nov 2026](images/home-light-and-dark.png)

## Two checks that changed the design

**The video highlight disappeared in greyscale.** Greyscale shows what colour-blind viewers
(about 1 in 12 men) can rely on: brightness, not hue. Every direction changed only the word's
colour in the video. Against the other words, the yellow is 1.06:1 in brightness, so the
spoken word disappears. A marker behind the word, with dark text, stands out by its shape (WCAG
1.4.1, use of colour). This needs a change in the renderer.

![The video word in colour and greyscale, before and after the marker](images/video-highlight-greyscale-check.png)

**Error text that passed AA but was hard to read.** Error messages in dark mode, such as "The
translation didn't load. Try again.", used #EF5350: 5.2:1 on the navy, a pass, but strong red on
saturated blue flickers at the edges. A lighter coral, #FF9E8F, is 9.1:1 and reads calmly.

![Error text on navy, red against coral](images/dark-error-red-vs-coral.png)

## The marker in detail

- **An edge on white.** No yellow reaches 3:1 against white and still looks yellow, so the fill
  is 1.44:1 on the light page. In the light theme the marker gets a 2px bottom edge in
  #9A7300 (4.35:1), which carries the 3:1 the marker needs as a signal (WCAG 1.4.11). Dark
  mode and the video don't need it: the marker is 12.5:1 on navy.
- **Space around the box in the video.** The renderer places every word itself, so a box drawn
  behind a word never moves the text; it only uses part of the space between words. A space in
  Inter SemiBold at 100px is 25px, so the box gets 8px on each side, leaving 17px to the next
  word, and a 10px corner radius. Every box is the same height, from the font's ascent and
  descent, so it doesn't jump between short words like "a" and tall ones like "São".
- **Punctuation inside the box.** The box covers the word as written, "semanas," included.
  Punctuation starts 3-8 px after the letter, so a box stopping at the letter runs under it or
  hugs one side.
- The direction images above come from the comparison board, made before these two decisions.
  They also align video lines to the left; the real video centres each line.

## Logo

A caption bubble crossed by the flag's curved band, drawn as the yellow marker. Chosen from five
concepts, each tried on white and on navy.

![The five logo concepts, each on white and on navy](images/logo-concepts.png)

- **Flag tile.** Too close to the flag itself. At 16px the bubble's tail is lost and it reads
  only as the flag.
- **Diamond bubble.** Reads as a diamond before a speech bubble.
- **Globe bubble.** Reads as a globe or a ball.
- **ã on the marker.** No clear meaning, and at 16px the tilde merges into the a.

**Checked at real size.** Each mark was rendered by Chromium at 16 and 32px, then enlarged so
each square is one screen pixel. The caption bubble still reads as a speech bubble at 16px.

![The five marks at 16 and 32px, on white and on navy, enlarged to show single pixels](images/logo-real-size-check.png)

**A light ring on navy.** Navy on navy is 1.15:1, so on dark backgrounds the bubble gets a
#E8ECF5 ring (15.2:1). The ring is thinner from 64px up, so it stays 1.5 to 4px wide at every
size. The favicon is one SVG that switches to the ringed mark when the browser is in dark mode,
so it shows on dark tab bars. Yellow appears only in the band, 10.9:1 on navy.

![The mark on white, on navy, as the YouTube picture, and as the favicon at 32 and 16px](images/logo-marks.png)

**The wordmark.** Barlow Condensed Bold in capitals. It started in Newsreader, but once the
covers landed it looked like one more heading. Barlow ties the logo to the cover titles and the
YouTube thumbnails. Three families, one job each: Newsreader for headings, Inter for reading,
Barlow for the brand and covers.

![The logo with the wordmark, on white and on navy](images/logo-wordmark.png)

In the video, the logo appears only on the end frame, never in a corner while the transcript
plays. The marks, lockups and end frame are on the Logo artboard in Paper's Style Guide page.

## Next

The renderer change: the navy background, the text colour, the marker box and the logo on the
end frame.
