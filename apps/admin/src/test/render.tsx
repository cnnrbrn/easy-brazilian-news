import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createMemoryHistory, RouterProvider } from '@tanstack/react-router';
import { render } from '@testing-library/react';

import { createAppRouter } from '../router';

// Renders the whole app at `path`, as a user arriving at that URL would see it.
export function renderRoute(path: string) {
  // A fresh client per test so no cached data leaks between them; no retries
  // so an error shows at once.
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const history = createMemoryHistory({ initialEntries: [path] });

  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={createAppRouter(queryClient, history)} />
    </QueryClientProvider>,
  );

  return { history };
}
