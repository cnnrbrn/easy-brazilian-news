import type { RefObject } from 'react';

import { writeCopy } from '@/api/copy';
import { CopyWriter } from '@/components/copy-writer';
import { Field, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';

type TitleFieldProps = {
  ref: RefObject<HTMLInputElement | null>;
  defaultValue?: string;
  errors: { message: string }[];
  // Generate writes from the Script field as it is now, unsaved edits included.
  scriptText: () => string;
  disabled: boolean;
  // Called on typing and on Generate, since setting the value in code fires no change event.
  onChange?: (title: string) => void;
};

// The episode title with its Generate button, shared by the new and edit pages.
export function TitleField({
  ref,
  defaultValue,
  errors,
  scriptText,
  disabled,
  onChange,
}: TitleFieldProps) {
  const isInvalid = errors.length > 0;

  // Fills the field only; nothing is saved until the form is submitted.
  function fillTitle(text: string) {
    if (ref.current) ref.current.value = text;
    onChange?.(text);
  }

  return (
    <Field data-invalid={isInvalid || undefined}>
      <div className="flex items-center justify-between gap-2">
        <FieldLabel htmlFor="title">Title</FieldLabel>
        <CopyWriter
          write={(provider) => writeCopy({ field: 'title', provider, script: scriptText() })}
          label="Title"
          hasText={() => (ref.current?.value ?? '') !== ''}
          onWritten={({ text }) => fillTitle(text)}
          disabled={disabled}
        />
      </div>
      <Input
        ref={ref}
        id="title"
        name="title"
        type="text"
        maxLength={200}
        defaultValue={defaultValue}
        onChange={(event) => onChange?.(event.target.value)}
        aria-invalid={isInvalid || undefined}
        aria-describedby={isInvalid ? 'title-error' : undefined}
      />
      <FieldError id="title-error" errors={errors} />
    </Field>
  );
}
