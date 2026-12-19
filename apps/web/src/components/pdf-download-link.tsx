import { type MouseEvent, useState } from 'react';

type PdfDownloadLinkProps = {
  slug: string;
  theme: 'light' | 'dark';
};

const layoutClasses =
  'h-12 items-center justify-center gap-sm rounded-md border text-[15px]/[20px] font-semibold md:h-10 md:w-fit md:pr-md md:pl-[14px] lg:h-auto lg:gap-[6px] lg:border-0 lg:p-0 lg:font-medium';

// The page renders one link per theme and CSS shows the one for the reader's theme, like the
// theme toggle: the server can't know the theme. A plain <a>, since the PDF is a server route.
export function PdfDownloadLink({ slug, theme }: PdfDownloadLinkProps) {
  const [isPreparing, setIsPreparing] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);
  const href = theme === 'dark' ? `/episodes/${slug}/pdf?theme=dark` : `/episodes/${slug}/pdf`;
  const showForTheme = theme === 'dark' ? 'hidden dark:flex' : 'flex dark:hidden';

  // Fetched here, not left to the browser, so the button can say it's working: the first
  // print of an episode takes about 2s. Without JavaScript the link still downloads.
  async function download() {
    setHasFailed(false);
    setIsPreparing(true);
    try {
      const response = await fetch(href);
      if (response.ok) {
        saveFile(await response.blob(), fileNameFrom(response) ?? `${slug}.pdf`);
      } else {
        setHasFailed(true);
      }
    } catch {
      // No connection.
      setHasFailed(true);
    } finally {
      setIsPreparing(false);
    }
  }

  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    event.preventDefault();
    if (!isPreparing) void download();
  }

  const stateClasses = isPreparing
    ? 'cursor-default border-line text-muted'
    : 'border-link text-link lg:underline';

  return (
    <div className={`${showForTheme} relative flex-col gap-sm`}>
      <a
        href={href}
        onClick={handleClick}
        aria-disabled={isPreparing}
        className={`flex ${layoutClasses} ${stateClasses}`}
      >
        {isPreparing ? (
          'Preparing PDF…'
        ) : (
          <>
            <DownloadIcon />
            Download PDF
          </>
        )}
      </a>

      {/* Stays until the next click. From md up it sits under the button without moving the heading. */}
      {hasFailed && (
        <p
          role="alert"
          className="text-[14px]/[20px] font-medium text-error md:absolute md:top-full md:right-0 md:mt-[6px] md:whitespace-nowrap"
        >
          Couldn't download the PDF. Try again.
        </p>
      )}
    </div>
  );
}

// The name the API gives the file, such as "<slug>-dark.pdf".
function fileNameFrom(response: Response): string | null {
  const disposition = response.headers.get('Content-Disposition') ?? '';
  const match = /filename="([^"]+)"/.exec(disposition);
  return match?.[1] ?? null;
}

function saveFile(file: Blob, fileName: string) {
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  // Freed a minute later, not at once: some browsers still read the file after click() returns.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

function DownloadIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="size-4 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 3v12m-5-5 5 5 5-5M5 21h14" />
    </svg>
  );
}
