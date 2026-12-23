import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createFileRoute, useRouter } from '@tanstack/react-router';
import { useState, type SubmitEvent } from 'react';

import { fetchIsAdmin } from '@/api/admin-check';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { authClient, sessionQueryOptions } from '@/lib/auth-client';
import { safeRedirect } from '@/lib/safe-redirect';

export const Route = createFileRoute('/login')({
  validateSearch: (search: Record<string, unknown>): { redirect?: string } => ({
    redirect: typeof search.redirect === 'string' ? search.redirect : undefined,
  }),
  component: LoginPage,
});

function LoginPage() {
  const { redirect } = Route.useSearch();
  const router = useRouter();
  const queryClient = useQueryClient();
  // Set once a code is sent; switches the form to the code step.
  const [email, setEmail] = useState<string | null>(null);

  const sendCode = useMutation({
    mutationFn: async (address: string) => {
      const { error } = await authClient.emailOtp.sendVerificationOtp({
        email: address,
        type: 'sign-in',
      });
      if (error) throw new Error(error.message ?? 'The code could not be sent. Try again.');
    },
    onSuccess: (_, address) => setEmail(address),
  });

  const signIn = useMutation({
    mutationFn: async (otp: string) => {
      const { error } = await authClient.signIn.emailOtp({ email: email ?? '', otp });
      if (error) throw new Error(error.message ?? "That code didn't work. Try again.");

      // Learners can sign in too (for PDFs), so sign them straight back out here.
      const isAdmin = await fetchIsAdmin();
      if (!isAdmin) {
        await authClient.signOut();
        throw new Error("That email isn't an admin.");
      }
    },
    onSuccess: () => {
      // The cached answer says signed out; drop it so the guard asks the API again.
      queryClient.removeQueries({ queryKey: sessionQueryOptions.queryKey });
      router.history.push(safeRedirect(redirect));
    },
  });

  function handleEmailSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    sendCode.mutate(String(new FormData(event.currentTarget).get('email')));
  }

  function changeEmail() {
    // Otherwise the last email's error shows under the next email's code.
    signIn.reset();
    setEmail(null);
  }

  function handleCodeSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    signIn.mutate(String(new FormData(event.currentTarget).get('code')));
  }

  return (
    <main className="flex min-h-svh items-center justify-center p-6">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>
            <h1>Log in</h1>
          </CardTitle>
          <CardDescription>
            {email === null
              ? "We'll email you a 6-digit code."
              : `We sent a 6-digit code to ${email}.`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {/* Different keys: the two forms have the same shape, so React would otherwise reuse
              the email input for the code and keep the typed email in it. */}
          {email === null ? (
            <form key="email" onSubmit={handleEmailSubmit}>
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="email">Email</FieldLabel>
                  <Input id="email" name="email" type="email" autoComplete="email" required />
                </Field>
                {sendCode.error && <FieldError>{sendCode.error.message}</FieldError>}
                <Button type="submit" disabled={sendCode.isPending}>
                  {sendCode.isPending ? 'Sending...' : 'Send code'}
                </Button>
              </FieldGroup>
            </form>
          ) : (
            <form key="code" onSubmit={handleCodeSubmit}>
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="code">Code</FieldLabel>
                  <Input
                    id="code"
                    name="code"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    pattern="[0-9]{6}"
                    maxLength={6}
                    required
                    autoFocus
                  />
                </Field>
                {signIn.error && <FieldError>{signIn.error.message}</FieldError>}
                <Button type="submit" disabled={signIn.isPending}>
                  {signIn.isPending ? 'Logging in...' : 'Log in'}
                </Button>
                <Button type="button" variant="ghost" onClick={changeEmail}>
                  Use a different email
                </Button>
              </FieldGroup>
            </form>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
