import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { HomePage } from './index';

// A first test, so the app's test setup runs in CI from the start.
describe('HomePage', () => {
  it('shows the site name as the page heading', () => {
    render(<HomePage episodes={[]} />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Easy Brazilian News' }),
    ).toBeInTheDocument();
  });
});
