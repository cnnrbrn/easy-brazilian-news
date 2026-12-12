import type { QueryClient } from '@tanstack/react-query';
import { createRootRouteWithContext, Outlet } from '@tanstack/react-router';

import { Toaster } from '@/components/ui/sonner';

// The sidebar shell lives in _authed.tsx, so the login page renders without it.
export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  component: RootLayout,
});

// One Toaster for the whole app, so a toast survives the page that fired it.
function RootLayout() {
  return (
    <>
      <Outlet />
      <Toaster />
    </>
  );
}
