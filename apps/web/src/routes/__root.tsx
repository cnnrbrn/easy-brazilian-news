import {
  createRootRoute,
  HeadContent,
  Scripts,
  useMatches,
  useSearch,
} from '@tanstack/react-router';
import { TanStackRouterDevtools } from '@tanstack/react-router-devtools';
import type { ReactNode } from 'react';

// ?url gives the built file's address, so the CSS loads as a <link> in the server-rendered HTML.
import { SiteFooter } from '../components/site-footer';
import { SiteHeader } from '../components/site-header';
import { SITE_DESCRIPTION } from '../lib/seo';
import { fetchSignedInUser } from '../lib/session';
import appCss from '../styles/app.css?url';

// A route sets `staticData: { isPrintPage: true }` to leave out the site header and footer.
declare module '@tanstack/react-router' {
  interface StaticDataRouteOption {
    isPrintPage?: boolean;
  }
}

// From Umami Cloud's website settings (ADR 0009). Not a secret: it's in every page's HTML.
const UMAMI_WEBSITE_ID = '2fde63f0-b65b-4c1b-9fd3-b842bfbfd195';

// Runs in <head> before the page draws, so it never flashes the wrong theme. A saved choice
// wins, then the device setting. Same storage key as the admin.
const themeScript = `try {
  const saved = localStorage.getItem('theme');
  const isDark = saved ? saved === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  document.documentElement.classList.toggle('dark', isDark);
} catch {}`;

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: 'Easy Brazilian News' },
      // A page's own description replaces this one: the deepest route's meta wins per name.
      { name: 'description', content: SITE_DESCRIPTION },
      { property: 'og:description', content: SITE_DESCRIPTION },
      { property: 'og:site_name', content: 'Easy Brazilian News' },
    ],
    links: [
      { rel: 'stylesheet', href: appCss },
      // The .ico is for browsers without SVG favicons; the SVG adds a ring on dark tab bars.
      { rel: 'icon', href: '/favicon.ico', sizes: '32x32' },
      { rel: 'icon', href: '/icon.svg', type: 'image/svg+xml' },
      { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
      { rel: 'manifest', href: '/manifest.webmanifest' },
    ],
  }),
  // The page around every route, rendered on the server. A shell, not `component`, so the
  // <html> document is still there when a route errors or isn't found.
  // Runs before every page change, so the header and /account always see the current session.
  // Its result goes into the router context, where any route's beforeLoad can read it.
  beforeLoad: async () => ({ signedInUser: await fetchSignedInUser() }),
  shellComponent: RootDocument,
});

function RootDocument({ children }: { children: ReactNode }) {
  const isPrintPage = useMatches({
    select: (matches) => matches.some((match) => match.staticData.isPrintPage),
  });
  const search = useSearch({ strict: false });
  // A print page takes its theme from the URL, not the reader's saved choice: Chromium has none.
  const isDarkPrintPage = isPrintPage && search.theme === 'dark';

  return (
    // The script adds `dark` before React hydrates, so the class differs from the server's on purpose.
    <html lang="en" className={isDarkPrintPage ? 'dark' : undefined} suppressHydrationWarning>
      <head>
        <HeadContent />
        {!isPrintPage && <script dangerouslySetInnerHTML={{ __html: themeScript }} />}
        {/* Production only, so local visits aren't counted. It also counts route changes,
            since it watches the browser history. Not on print pages: only Chromium opens them,
            to make a PDF. */}
        {import.meta.env.PROD && !isPrintPage && UMAMI_WEBSITE_ID && (
          <script defer src="https://cloud.umami.is/script.js" data-website-id={UMAMI_WEBSITE_ID} />
        )}
      </head>
      {/* A column the height of the screen, so the footer stays at the bottom of short pages. */}
      <body className="flex min-h-dvh flex-col bg-bg font-body text-text">
        {!isPrintPage && <SiteHeader />}
        <div className="flex-1">{children}</div>
        {!isPrintPage && <SiteFooter />}
        {/* Renders nothing in production builds. */}
        <TanStackRouterDevtools position="bottom-right" />
        <Scripts />
      </body>
    </html>
  );
}
