// The API's error body: `message` always, `errors` only on a 400 from validation.
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly fieldErrors: { field: string; message: string }[] = [],
  ) {
    super(message);
  }
}

export async function toApiError(res: Response): Promise<ApiError> {
  // A proxy or crash can return a non-JSON body.
  const body = (await res.json().catch(() => ({}))) as {
    message?: string;
    errors?: { field: string; message: string }[];
  };

  return new ApiError(res.status, body.message ?? `Request failed (${res.status})`, body.errors);
}
