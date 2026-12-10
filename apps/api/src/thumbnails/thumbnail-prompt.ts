import type { CoverColour } from '@ebn/contracts';

// The site's cover colours (docs/design/07-visual-direction.md). Navy ink passes contrast on all five.
export const COVER_COLOURS: Record<CoverColour, string> = {
  coral: '#F2967A',
  blue: '#5B9EEB',
  pink: '#F4A7C4',
  jade: '#3DBE9A',
  sand: '#E8D5AE',
};

const NAVY = '#10214A';
const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

/** "2026-11-06" becomes "6 NOV". Read from the string, so the server's time zone can't shift the day. */
export function thumbnailDate(isoDate: string): string {
  const month = Number(isoDate.slice(5, 7));
  const day = Number(isoDate.slice(8, 10));
  return `${day} ${MONTHS[month - 1]}`;
}

// A story title is a line starting with "# ", as in the script editor.
const TITLE_LINE = /^#\s+/;

/**
 * The first story in the script: its title line and everything up to the next title.
 * A script with no titles is one story, so all of it is returned.
 */
export function mainStory(script: string): string {
  const lines = script.split('\n');
  const start = lines.findIndex((line) => TITLE_LINE.test(line));
  if (start === -1) return script.trim();

  const nextTitle = lines.findIndex((line, index) => index > start && TITLE_LINE.test(line));
  const end = nextTitle === -1 ? lines.length : nextTitle;
  return lines.slice(start, end).join('\n').trim();
}

// One per candidate, so the admin picks between different ideas, not three takes on one.
const THUMBNAIL_SUBJECTS = [
  'the place or building where the story happens',
  'one object that belongs to the story',
  'one person doing something specific to the story',
];

// With a direction the editor picks the subject, so the candidates differ in composition instead.
const DIRECTED_SUBJECTS = [
  'what the editor asks for below, as a close-up: the main thing drawn large and simple',
  'what the editor asks for below, drawn smaller, with one or two related objects next to it',
  "what the editor asks for below, with a person's hands using it or acting on it",
];

export function thumbnailSubjects(direction?: string): string[] {
  if (direction) return DIRECTED_SUBJECTS;
  return THUMBNAIL_SUBJECTS;
}

export function thumbnailPrompt(input: {
  title: string;
  date: string;
  colour: CoverColour;
  subject: string;
  // The main story's text, so the drawing is about this story, not just the headline's words.
  story: string;
  // The editor's own direction. Without it the same story always gets nearly the same drawings.
  direction?: string;
}): string {
  const headline = input.title.toUpperCase();
  const date = thumbnailDate(input.date);

  const lines = [
    'A 1280x720 YouTube thumbnail for a slow Brazilian Portuguese news show.',
    `Background: one flat colour, ${COVER_COLOURS[input.colour]}, with no gradient, texture or border.`,
    `Top left: the headline "${headline}", spelt exactly like that, in large bold condensed sans-serif capitals like Barlow Condensed Bold, in navy ${NAVY}. Left-aligned, two or three lines, no wider than half the image.`,
    `Bottom left: a navy rounded rectangle with "${date}" in white bold condensed capitals.`,
    `Right side: one understated editorial line illustration of ${input.subject}, drawn with few clean navy ink lines of slightly varying weight, bold enough to read at small sizes. Grown-up, like a newspaper spot illustration, not an icon. No hatching, cross-hatching, texture, shading, fills, background scenery or other colours.`,
    'The illustration sits inside the right third of the image with clear space all round, and does not touch the edges.',
    'Draw something specific to this story that a reader would recognise, not a generic person showing an emotion.',
    'Any people are adults with realistic proportions and calm expressions. No icons, symbols, tick marks, emoji-style faces or cartoon expressions.',
    'Keep the bottom-right corner empty, because YouTube shows the video length there.',
    'No other text, logos or borders.',
  ];

  if (input.direction) {
    lines.push(
      `Direction from the editor. Follow it, in the composition described above: ${input.direction}`,
    );
  }

  // Last, and fenced, so it reads as material to draw from, not more instructions.
  lines.push(
    `The story, in Portuguese, for context only. None of its words go in the image:\n"""\n${input.story}\n"""`,
  );

  return lines.join('\n');
}
