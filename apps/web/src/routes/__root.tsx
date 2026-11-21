import { createRootRoute, HeadContent, Scripts } from '@tanstack/react-router';
import { TanStackRouterDevtools } from '@tanstack/react-router-devtools';
import type { ReactNode } from 'react';

// ?url gives the built file's address, so the CSS loads as a <link> in the server-rendered HTML.
import { SiteFooter } from '../components/site-footer';
import { SiteHeader } from '../components/site-header';
import appCss from '../styles/app.css?url';

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: 'Easy Brazilian News' },
    ],
    links: [{ rel: 'stylesheet', href: appCss }],
  }),
  // The page around every route, rendered on the server. A shell, not `component`, so the
  // <html> document is still there when a route errors or isn't found.
  shellComponent: RootDocument,
});

function RootDocument({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      {/* A column the height of the screen, so the footer stays at the bottom of short pages. */}
      <body className="flex min-h-dvh flex-col bg-bg font-body text-text">
        <SiteHeader />
        <div className="flex-1">{children}</div>
        <SiteFooter />
        {/* Renders nothing in production builds. */}
        <TanStackRouterDevtools position="bottom-right" />
        <Scripts />
      </body>
    </html>
  );
}
