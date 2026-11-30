import { describe, expect, it } from 'vitest';

import { cleanSummary } from './clean-summary';

describe('cleanSummary', () => {
  it('keeps the formatting the editor makes', () => {
    const html =
      '<p>This <strong>week</strong> in <em>Brazil</em>.</p><ul><li><p>Rain</p></li></ul><p><a href="https://example.com">Source</a></p>';

    expect(cleanSummary(html)).toBe(html);
  });

  it('removes scripts, event handlers and javascript links', () => {
    const html =
      '<p onclick="steal()">News<script>steal()</script></p><img src="x" onerror="steal()"><a href="javascript:steal()">Link</a>';

    expect(cleanSummary(html)).toBe('<p>News</p><a>Link</a>');
  });

  it.each(['<p></p>', '<p>&nbsp;</p>'])('returns null for %j, which has no text', (html) => {
    expect(cleanSummary(html)).toBeNull();
  });
});
