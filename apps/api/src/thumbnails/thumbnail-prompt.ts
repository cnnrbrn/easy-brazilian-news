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

export function thumbnailPrompt(input: {
  title: string;
  date: string;
  colour: CoverColour;
}): string {
  const headline = input.title.toUpperCase();
  const date = thumbnailDate(input.date);

  return [
    'A 1280x720 YouTube thumbnail for a slow Brazilian Portuguese news show.',
    `Background: one flat colour, ${COVER_COLOURS[input.colour]}, with no gradient, texture or border.`,
    `Top left: the headline "${headline}", spelt exactly like that, in large bold condensed sans-serif capitals like Barlow Condensed Bold, in navy ${NAVY}. Left-aligned, two or three lines, no wider than half the image.`,
    `Bottom left: a navy rounded rectangle with "${date}" in white bold condensed capitals.`,
    `Right half: one simple line drawing of the headline's subject. Navy lines only, relatively thick and even and easy to distinguish, with rounded ends. No shading, hatching, fills or other colours.`,
    'Keep the bottom-right corner empty, because YouTube shows the video length there.',
    'No other text, logos or borders.',
  ].join('\n');
}
