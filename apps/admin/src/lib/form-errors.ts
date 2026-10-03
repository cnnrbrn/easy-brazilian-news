import { ApiError } from '@/api/api-error';

// A form field's messages from a failed mutation; empty for any other error.
export function fieldErrors(error: unknown, field: string): { message: string }[] {
  if (!(error instanceof ApiError)) return [];

  return error.fieldErrors.filter((e) => e.field === field);
}
