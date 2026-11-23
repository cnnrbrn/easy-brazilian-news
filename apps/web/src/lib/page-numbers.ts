// The first and last page, and the pages next to the current one. A gap of more than one page
// becomes '…'; a gap of exactly one shows that page, since '…' would take the same space.
export function pageNumbers(current: number, count: number): (number | '…')[] {
  const wanted = [1, current - 1, current, current + 1, count].filter(
    (page) => page >= 1 && page <= count,
  );
  const pages = [...new Set(wanted)].sort((a, b) => a - b);

  const result: (number | '…')[] = [];
  let previous = 0;

  for (const page of pages) {
    if (page - previous === 2) {
      result.push(previous + 1);
    } else if (page - previous > 2) {
      result.push('…');
    }
    result.push(page);
    previous = page;
  }

  return result;
}
