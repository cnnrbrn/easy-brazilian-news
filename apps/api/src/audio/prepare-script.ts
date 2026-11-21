/** Where a story title sits in the prepared text, by character position. `end` is exclusive. */
export type TitleRange = { start: number; end: number };

export type PreparedScript = { text: string; titles: TitleRange[] };

// A story title is a line starting with "# ".
const TITLE_MARKER = /^#\s+/;

/** Strips the title markers before the text goes to ElevenLabs, and notes where each title ends up. */
export function prepareScript(script: string): PreparedScript {
  const titles: TitleRange[] = [];
  let offset = 0;

  const lines = script.split('\n').map((line) => {
    const marker = TITLE_MARKER.exec(line);
    const cleaned = marker ? line.slice(marker[0].length) : line;
    if (marker) titles.push({ start: offset, end: offset + cleaned.length });
    // +1 for the "\n" that join puts back.
    offset += cleaned.length + 1;
    return cleaned;
  });

  return { text: lines.join('\n'), titles };
}
