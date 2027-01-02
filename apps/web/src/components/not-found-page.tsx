import { Link } from '@tanstack/react-router';

export function NotFoundPage() {
  return (
    <main className="page-width flex flex-col gap-lg pt-10 pb-2xl md:pt-14">
      <div className="flex flex-col gap-sm">
        <h1 className="font-heading text-2xl/2xl font-semibold tracking-tight md:text-3xl/3xl">
          Page not found
        </h1>
        <p className="text-base/base">We couldn&apos;t find that page. It may have moved.</p>
      </div>
      <Link
        to="/episodes"
        className="flex h-12 items-center justify-center rounded-md bg-text px-5 text-base/sm font-semibold text-bg md:self-start"
      >
        See all episodes
      </Link>
    </main>
  );
}
