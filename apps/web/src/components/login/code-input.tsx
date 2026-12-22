import { type ChangeEvent, type Ref, useId, useState } from 'react';

const CODE_LENGTH = 6;

// One real <input> lies over six boxes that only draw its digits. Six inputs would break
// pasting and the phone's "fill code from email", and a screen reader would hear six fields.
// errorId: the id of the error message under the boxes, while one is shown.
// ref: the real <input>, so the code step can select the digits after a wrong code.
export function CodeInput({
  errorId,
  ref,
}: {
  errorId: string | undefined;
  ref?: Ref<HTMLInputElement>;
}) {
  const inputId = useId();
  const [code, setCode] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const hasError = errorId !== undefined;
  // The box the next digit goes in, or the last box once all six are typed.
  const activeBox = Math.min(code.length, CODE_LENGTH - 1);

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    // Digits only, so a pasted "123 456" still fits.
    setCode(event.target.value.replace(/\D/g, '').slice(0, CODE_LENGTH));
  }

  function boxBorderClass(index: number) {
    if (hasError) return 'border-2 border-error';
    if (isFocused && index === activeBox) return 'border-2 border-text';
    return 'border border-field';
  }

  return (
    <div className="relative">
      <label htmlFor={inputId} className="sr-only">
        Code
      </label>
      <div aria-hidden="true" className="flex gap-sm">
        {/* Index keys are fine: the six boxes never move or change in number. */}
        {Array.from({ length: CODE_LENGTH }, (_, index) => (
          <div
            key={index}
            className={`flex h-14 flex-1 items-center justify-center rounded-md text-[22px]/[28px] font-medium ${boxBorderClass(index)}`}
          >
            {code[index]}
          </div>
        ))}
      </div>
      {/* No maxLength: the browser would cut a pasted "123 456" to "123 45" before handleChange. */}
      <input
        ref={ref}
        id={inputId}
        name="code"
        value={code}
        onChange={handleChange}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="[0-9]{6}"
        required
        aria-invalid={hasError}
        aria-describedby={errorId}
        autoFocus
        className="absolute inset-0 bg-transparent text-transparent caret-transparent outline-none selection:bg-transparent"
      />
    </div>
  );
}
