import { DrizzleQueryError } from 'drizzle-orm';
import { expect, it } from 'vitest';

import { withoutQueryValues } from './without-query-values';

// Drizzle's own error, so this fails if an update changes the message.
it('removes the values from a failed query, also when one has line breaks', () => {
  const error = new DrizzleQueryError('insert into "feedback" values ($1, $2)', [
    'First line\nSecond line',
    'reader@example.com',
  ]);

  expect(withoutQueryValues(error.message)).toBe(
    'Failed query: insert into "feedback" values ($1, $2)',
  );
});
