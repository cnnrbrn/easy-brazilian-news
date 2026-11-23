import '@testing-library/jest-dom/vitest';
import { cleanup, configure } from '@testing-library/react';
import { afterEach } from 'vitest';

// CI runners are slower; the first test in a file also loads the route's code.
configure({ asyncUtilTimeout: 5000 });

// Vitest has no globals here, so Testing Library can't register this itself.
afterEach(() => {
  cleanup();
});

// jsdom doesn't implement it; the router calls it on navigation.
window.scrollTo = () => {};

// jsdom doesn't implement it; Radix tooltips measure with it when a click hovers a sidebar button.
window.ResizeObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

// jsdom doesn't implement it; the sidebar calls it. Never matching gives tests the desktop layout.
window.matchMedia = (query) => ({
  matches: false,
  media: query,
  onchange: null,
  addEventListener: () => {},
  removeEventListener: () => {},
  addListener: () => {},
  removeListener: () => {},
  dispatchEvent: () => false,
});
