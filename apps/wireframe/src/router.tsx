import { useSyncExternalStore, type MouseEvent, type ReactNode } from 'react';

// A small client-side router: the History API plus one event, enough for a handful of pages.
// The host must serve index.html for every path.

const NAVIGATE_EVENT = 'wireframe:navigate';

function subscribe(onChange: () => void) {
  window.addEventListener('popstate', onChange);
  window.addEventListener(NAVIGATE_EVENT, onChange);
  return () => {
    window.removeEventListener('popstate', onChange);
    window.removeEventListener(NAVIGATE_EVENT, onChange);
  };
}

// A string, so the snapshot only changes when the address does. The hash is left out:
// story links jump within the page and shouldn't re-render it.
function currentHref() {
  return window.location.pathname + window.location.search;
}

export function useLocation() {
  const href = useSyncExternalStore(subscribe, currentHref);
  const url = new URL(href, window.location.origin);
  return { href, pathname: url.pathname, searchParams: url.searchParams };
}

export function navigate(to: string) {
  window.history.pushState(null, '', to);
  window.dispatchEvent(new Event(NAVIGATE_EVENT));
  window.scrollTo({ top: 0, behavior: 'instant' });
}

type LinkProps = {
  to: string;
  className?: string;
  onClick?: () => void;
  children: ReactNode;
};

export function Link({ to, className, onClick, children }: LinkProps) {
  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    onClick?.();
    // Leave new-tab and new-window clicks to the browser.
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }
    event.preventDefault();
    navigate(to);
  }

  return (
    <a href={to} className={className} onClick={handleClick}>
      {children}
    </a>
  );
}
