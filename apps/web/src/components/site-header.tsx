import { Link } from '@tanstack/react-router';

import { Logo } from './logo';
import { MobileMenu } from './mobile-menu';
import { ThemeToggle } from './theme-toggle';

export function SiteHeader() {
  return (
    <header className="border-b border-line">
      <div className="page-width flex items-center justify-between py-3 md:py-5">
        <Logo />
        <div className="flex items-center gap-sm">
          {/* The links show from tablet up; phones get them in the menu. */}
          <nav aria-label="Main" className="flex items-center gap-lg">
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
          <MobileMenu />
        </div>
      </div>
    </header>
  );
}
