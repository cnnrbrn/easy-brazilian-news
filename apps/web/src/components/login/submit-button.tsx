import type { ReactNode } from 'react';
import { useFormStatus } from 'react-dom';

// useFormStatus reads the <form> it sits in, so it only works in a component inside the form.
export function SubmitButton({
  pendingText,
  children,
}: {
  pendingText: string;
  children: ReactNode;
}) {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      className="h-12 rounded-md bg-text text-base/sm font-semibold text-bg disabled:opacity-60"
    >
      {pending ? pendingText : children}
    </button>
  );
}
