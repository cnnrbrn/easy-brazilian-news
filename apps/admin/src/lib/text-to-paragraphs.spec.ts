import { describe, expect, it } from 'vitest';

import { textToParagraphs } from './text-to-paragraphs';

describe('textToParagraphs', () => {
  it('makes a paragraph of each block of text between blank lines', () => {
    expect(textToParagraphs('Heavy rain\nin the south.\n\n\nA new law on work.\n')).toBe(
      '<p>Heavy rain in the south.</p><p>A new law on work.</p>',
    );
  });

  it('escapes HTML, so it shows as text', () => {
    expect(textToParagraphs('Pay < 5% & <b>more</b>')).toBe(
      '<p>Pay &lt; 5% &amp; &lt;b&gt;more&lt;/b&gt;</p>',
    );
  });
});
