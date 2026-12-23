import { createFileRoute, Outlet, redirect } from '@tanstack/react-router';

import { isAdminQueryOptions } from '@/api/admin-check';
import { AppBreadcrumbs } from '@/components/app-breadcrumbs';
import { AppSidebar } from '@/components/app-sidebar';
import { Separator } from '@/components/ui/separator';
import { SidebarInset, SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import { TooltipProvider } from '@/components/ui/tooltip';
import { sessionQueryOptions } from '@/lib/auth-client';

// Pathless: wraps every page except /login without adding to the URL.
export const Route = createFileRoute('/_authed')({
  // Runs before any child loads, so a signed-out visitor never sees a page flash up first.
  beforeLoad: async ({ context, location }) => {
    // 'static' returns the cached session without asking the API again; replaces the deprecated ensureQueryData.
    const session = await context.queryClient.query({
      ...sessionQueryOptions,
      staleTime: 'static',
    });

    if (!session) {
      throw redirect({ to: '/login', search: { redirect: location.href } });
    }

    // Learners can sign in too (for PDFs), so a session alone doesn't mean admin.
    const isAdmin = await context.queryClient.query({
      ...isAdminQueryOptions(session.user.id),
      staleTime: 'static',
    });

    if (!isAdmin) {
      throw redirect({ to: '/login' });
    }
  },
  component: () => (
    // The sidebar's collapsed-state tooltips need a provider above them.
    <TooltipProvider>
      <SidebarProvider>
        <AppSidebar />
        <SidebarInset>
          <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
            <SidebarTrigger className="-ml-1" />
            <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
            <AppBreadcrumbs />
          </header>
          <div className="w-full p-6">
            <Outlet />
          </div>
        </SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
  ),
});
