import type { QueryClient } from '@tanstack/react-query';
import { createRootRouteWithContext, Outlet } from '@tanstack/react-router';

// The sidebar shell lives in _authed.tsx, so the login page renders without it.
export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  component: Outlet,
});
