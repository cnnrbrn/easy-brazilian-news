import { emailOTPClient } from 'better-auth/client/plugins';
import { createAuthClient } from 'better-auth/react';

// No baseURL: it calls /api/auth on this site, which goes straight to the API (ADR 0014).
export const authClient = createAuthClient({
  plugins: [emailOTPClient()],
});
