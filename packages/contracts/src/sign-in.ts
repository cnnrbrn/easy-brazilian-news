// The API's error code when an email has had too many sign-in codes in an hour. The web app
// matches on it, because Better Auth's per-IP limit is a 429 too.
export const TOO_MANY_CODES_FOR_EMAIL_ERROR = 'TOO_MANY_CODES_FOR_EMAIL';
