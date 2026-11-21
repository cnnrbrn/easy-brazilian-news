import { Link } from '@tanstack/react-router';

import { Logo } from './logo';
import { ThemeToggle } from './theme-toggle';

export function SiteHeader() {
  return (
    <header className="border-b border-line">
      <div className="page-width flex items-center justify-between py-3 md:py-5">
        <Logo />
        {/* The links are hidden on phones, which get the menu instead, in its own PR. */}
        <nav aria-label="Main" className="flex items-center gap-sm md:gap-lg">
          <Link
            to="/how-it-works"
            className="hidden text-[15px] leading-[18px] font-medium md:block"
          >
            How it works
          </Link>
          <ThemeToggle />
          <Link
            to="/login"
            className="hidden rounded-md bg-text px-5 py-3 text-[15px] leading-[18px] font-semibold text-bg md:block"
          >
            Log in
          </Link>
        </nav>
      </div>
    </header>
  );
}
