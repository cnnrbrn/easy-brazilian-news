import { useRouter } from '@tanstack/react-router';

export function ErrorPage() {
  const router = useRouter();

  return (
    <main className="page-width flex flex-col gap-lg pt-10 pb-2xl md:pt-14">
      <div className="flex flex-col gap-sm">
        <h1 className="font-heading text-2xl/2xl font-semibold tracking-tight md:text-3xl/3xl">
          Something went wrong
        </h1>
        <p className="text-base/base">We couldn&apos;t load this page. Try again in a moment.</p>
      </div>
      <button
        type="button"
        // Runs the page's loader again. The router clears the error when it does.
        onClick={() => void router.invalidate()}
        className="flex h-12 cursor-pointer items-center justify-center rounded-md bg-text px-5 text-base/sm font-semibold text-bg md:self-start"
      >
        Try again
      </button>
    </main>
  );
}
