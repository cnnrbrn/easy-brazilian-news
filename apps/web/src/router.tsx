import { createRouter } from '@tanstack/react-router';

import { ErrorPage } from './components/error-page';
import { NotFoundPage } from './components/not-found-page';
import { routeTree } from './routeTree.gen';

// Start calls this once per request on the server, and once in the browser.
export function getRouter() {
  return createRouter({
    routeTree,
    // For an address no route matches, and for any loader that throws notFound().
    defaultNotFoundComponent: NotFoundPage,
    // For a loader or a component that throws anything else.
    defaultErrorComponent: ErrorPage,
    // Starts loading a page's code and data when the pointer is over its link.
    defaultPreload: 'intent',
    scrollRestoration: true,
  });
}
