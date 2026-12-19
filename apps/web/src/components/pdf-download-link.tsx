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
  const href = theme === 'dark' ? `/episodes/${slug}/pdf?theme=dark` : `/episodes/${slug}/pdf`;
  const showForTheme = theme === 'dark' ? 'hidden dark:flex' : 'flex dark:hidden';

  // Fetched here, not left to the browser, so the button can say it's working: the first
  // print of an episode takes about 2s. Without JavaScript the link still downloads.
  async function download(event: MouseEvent<HTMLAnchorElement>) {
    event.preventDefault();
    if (isPreparing) return;

    setIsPreparing(true);
    try {
      const response = await fetch(href);
      if (!response.ok) return;
      saveFile(await response.blob(), fileNameFrom(response) ?? `${slug}.pdf`);
    } finally {
      setIsPreparing(false);
    }
  }

  const stateClasses = isPreparing
    ? 'cursor-default border-line text-muted'
    : 'border-link text-link lg:underline';

  return (
    <a
      href={href}
      onClick={download}
      aria-disabled={isPreparing}
      className={`${showForTheme} ${layoutClasses} ${stateClasses}`}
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
