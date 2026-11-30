import sanitizeHtml from 'sanitize-html';

/**
 * Keeps only the tags the admin's editor makes, so the public page can render the summary as HTML.
 * Null when there is no text: an empty editor still sends "<p></p>".
 */
export function cleanSummary(html: string): string | null {
  const clean = sanitizeHtml(html, {
    allowedTags: ['p', 'br', 'strong', 'em', 'ul', 'li', 'a'],
    allowedAttributes: { a: ['href'] },
    allowedSchemes: ['http', 'https', 'mailto'],
  }).trim();

  const text = sanitizeHtml(clean, { allowedTags: [], allowedAttributes: {} });
  return text.trim() === '' ? null : clean;
}
