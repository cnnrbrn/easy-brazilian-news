import { Link } from '@tanstack/react-router';

export function SiteFooter() {
  return (
    <footer className="border-t border-line bg-surface">
      {/* Links first on phones, the copyright first from tablet up, as in Paper. */}
      <div className="page-width flex flex-col gap-3 pt-lg pb-xl text-sm/sm text-muted md:flex-row-reverse md:items-center md:justify-between md:py-xl">
        <nav aria-label="Footer" className="flex flex-wrap gap-x-lg gap-y-sm">
          <Link to="/how-it-works">How it works</Link>
          <Link to="/terms">Terms</Link>
          <Link to="/privacy">Privacy</Link>
          <Link to="/feedback" className="text-link underline">
            Send feedback
          </Link>
        </nav>
        <p>© {new Date().getFullYear()} Easy Brazilian News</p>
      </div>
    </footer>
  );
}
