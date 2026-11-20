import { createRouter } from '@tanstack/react-router';

import { routeTree } from './routeTree.gen';

// Start calls this once per request on the server, and once in the browser.
export function getRouter() {
  return createRouter({
    routeTree,
    // Starts loading a page's code and data when the pointer is over its link.
    defaultPreload: 'intent',
    scrollRestoration: true,
  });
}
