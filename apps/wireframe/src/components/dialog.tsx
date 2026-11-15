import { useEffect, useRef, type MouseEvent, type ReactNode, type SyntheticEvent } from 'react';

import { smallButton } from './styles';

type DialogProps = {
  label: string;
  onClose: () => void;
  className: string;
  children: ReactNode;
};

// A native modal <dialog>: the browser traps focus, closes it on Escape and makes the page
// behind it inert, with no library.
export function Dialog({ label, onClose, className, children }: DialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  function handleCancel(event: SyntheticEvent) {
    // Let React unmount it, so state and the DOM agree.
    event.preventDefault();
    onClose();
  }

  function handleClick(event: MouseEvent<HTMLDialogElement>) {
    // The content fills an inner element, so a click on the dialog itself is on the backdrop.
    if (event.target === event.currentTarget) onClose();
  }

  return (
    <dialog
      ref={dialogRef}
      aria-label={label}
      onCancel={handleCancel}
      onClick={handleClick}
      className={className}
    >
      {children}
    </dialog>
  );
}

// A bottom sheet on phone and tablet, a pop-up on desktop.
export function Sheet({ label, onClose, children }: Omit<DialogProps, 'className'>) {
  return (
    <Dialog
      label={label}
      onClose={onClose}
      className="m-0 mt-auto max-h-[90svh] w-full max-w-none bg-transparent p-0 text-ink backdrop:bg-black/40 lg:m-auto lg:w-110"
    >
      <div className="rounded-t-2xl bg-white px-5 pt-3 pb-8 lg:rounded-xl lg:p-8">
        <div className="mb-4 flex justify-center lg:hidden">
          <div className="h-1 w-10 rounded-xs bg-line" />
        </div>
        {children}
      </div>
    </Dialog>
  );
}

type SheetHeaderProps = { title: string; subtitle?: string; onClose?: () => void };

export function SheetHeader({ title, subtitle, onClose }: SheetHeaderProps) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="flex flex-col gap-1.5">
        <h2 className="text-[22px]/7 font-bold lg:text-2xl/7.5">{title}</h2>
        {subtitle && <p className="text-[15px]/5 text-muted">{subtitle}</p>}
      </div>
      {onClose && (
        <button type="button" onClick={onClose} className={smallButton}>
          Close
        </button>
      )}
    </div>
  );
}
