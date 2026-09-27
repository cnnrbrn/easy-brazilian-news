import { createMemoryHistory, RouterProvider } from '@tanstack/react-router';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { createAppRouter } from '../router';

describe('/', () => {
  it('renders the episodes heading', async () => {
    const history = createMemoryHistory({ initialEntries: ['/'] });

    render(<RouterProvider router={createAppRouter(history)} />);

    expect(await screen.findByRole('heading', { name: 'Episodes' })).toBeInTheDocument();
  });
});
