import type { CopyField, CopyProvider } from '@ebn/contracts';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { ApiError } from '@/api/api-error';
import { copyProvidersQueryOptions, writeCopy } from '@/api/copy';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';

const PROVIDER_NAMES: Record<CopyProvider, string> = {
  claude: 'Claude',
  openai: 'OpenAI',
  deepseek: 'DeepSeek',
};

type CopyWriterProps = {
  episodeId: number;
  field: CopyField;
  // The field's visible label, such as "Summary", for the controls' accessible names.
  label: string;
  // When the field has text, the admin confirms before it's replaced.
  hasText: () => boolean;
  onWritten: (text: string) => void;
};

// Picks an LLM and writes the field from the saved script. Hidden when no LLM has a key.
export function CopyWriter({ episodeId, field, label, hasText, onWritten }: CopyWriterProps) {
  const { data } = useQuery(copyProvidersQueryOptions);
  const [selected, setSelected] = useState<CopyProvider>();
  const [confirmOpen, setConfirmOpen] = useState(false);

  const writeMutation = useMutation({
    mutationFn: (provider: CopyProvider) => writeCopy(episodeId, { field, provider }),
    onSuccess: ({ text }) => onWritten(text),
  });

  const providers = data?.providers ?? [];
  if (providers.length === 0) return null;

  // The first one with a key until the admin picks another.
  const provider = selected ?? providers[0]!;

  let errorMessage: string | undefined;
  if (writeMutation.error instanceof ApiError) {
    errorMessage = writeMutation.error.message;
  } else if (writeMutation.error) {
    errorMessage = 'Could not reach the server.';
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex items-center gap-2">
        <select
          aria-label={`LLM for ${label}`}
          value={provider}
          onChange={(event) => setSelected(event.target.value as CopyProvider)}
          className="h-7 rounded-lg border border-input bg-transparent px-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
        >
          {providers.map((option) => (
            <option key={option} value={option}>
              {PROVIDER_NAMES[option]}
            </option>
          ))}
        </select>
        <Button
          type="button"
          variant="outline"
          size="sm"
          aria-label={`Generate ${label}`}
          disabled={writeMutation.isPending}
          onClick={() => {
            if (hasText()) {
              setConfirmOpen(true);
            } else {
              writeMutation.mutate(provider);
            }
          }}
        >
          {writeMutation.isPending ? 'Writing...' : 'Generate'}
        </Button>
      </div>
      {/* Controlled, not a trigger: it only opens when the field has text. */}
      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Replace the {label.toLowerCase()}?</AlertDialogTitle>
            <AlertDialogDescription>
              {PROVIDER_NAMES[provider]} will write a new one in its place. Nothing is saved until
              you click Save changes.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => writeMutation.mutate(provider)}>
              Replace
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      {errorMessage && (
        <p role="alert" className="text-sm text-destructive">
          {errorMessage}
        </p>
      )}
    </div>
  );
}
