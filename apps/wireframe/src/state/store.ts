import { useSyncExternalStore } from 'react';

import { freshUsage, spendTap, todayKey, type Usage } from '../lib/limits';

// One store for everything the flows share, so every page and dialog sees the same login,
// limits and new-account flag. The saved part goes to localStorage, so a refresh halfway
// through a test keeps it.

export type LoginReason = 'pdf' | 'email' | 'limit' | 'header';

type SavedState = {
  // null when logged out.
  userEmail: string | null;
  // Emails that have logged in before. Logging in with any other email creates an account.
  accountEmails: string[];
  subscribedEmails: string[];
  usage: Usage;
};

type DialogState = {
  // Which login dialog is open, if any.
  loginReason: LoginReason | null;
  // Set after a new account is created, to ask about new-episode emails once.
  emailQuestionReason: LoginReason | null;
  isFeedbackOpen: boolean;
  toast: { id: number; message: string } | null;
};

export type AppState = SavedState & DialogState;

const STORAGE_KEY = 'ebn-wireframe-v1';

export const SUBSCRIBED_MESSAGE = "Done. You'll get an email when a new episode is out.";

function initialSavedState(): SavedState {
  return {
    userEmail: null,
    accountEmails: [],
    subscribedEmails: [],
    usage: freshUsage(todayKey()),
  };
}

const initialDialogState: DialogState = {
  loginReason: null,
  emailQuestionReason: null,
  isFeedbackOpen: false,
  toast: null,
};

function loadSavedState(): SavedState {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === null) return initialSavedState();
    return { ...initialSavedState(), ...(JSON.parse(saved) as Partial<SavedState>) };
  } catch {
    return initialSavedState();
  }
}

function save(current: AppState) {
  const { userEmail, accountEmails, subscribedEmails, usage } = current;
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ userEmail, accountEmails, subscribedEmails, usage }),
    );
  } catch {
    // Private mode or storage turned off: the prototype still works, it just forgets on refresh.
  }
}

let state: AppState = { ...loadSavedState(), ...initialDialogState };
const listeners = new Set<() => void>();

function notify() {
  for (const listener of listeners) listener();
}

function update(change: (current: AppState) => AppState) {
  state = change(state);
  save(state);
  notify();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

// A second tab logging in or resetting shows up here too.
window.addEventListener('storage', (event) => {
  if (event.key !== STORAGE_KEY) return;
  state = { ...state, ...loadSavedState() };
  notify();
});

// The selector must return a value from the state or a primitive, not a new object or array:
// useSyncExternalStore compares snapshots with Object.is and would re-render forever.
export function useAppState<Selected>(select: (current: AppState) => Selected): Selected {
  return useSyncExternalStore(subscribe, () => select(state));
}

export function useIsSubscribed(): boolean {
  return useAppState(
    (current) => current.userEmail !== null && current.subscribedEmails.includes(current.userEmail),
  );
}

// Toasts

let nextToastId = 1;

export function showToast(message: string) {
  const toast = { id: nextToastId, message };
  nextToastId += 1;
  update((current) => ({ ...current, toast }));
}

export function hideToast(id: number) {
  update((current) => (current.toast?.id === id ? { ...current, toast: null } : current));
}

// Login

export function openLogin(reason: LoginReason) {
  update((current) => ({ ...current, loginReason: reason }));
}

export function closeLogin() {
  update((current) => ({ ...current, loginReason: null }));
}

function loggedInMessage(reason: LoginReason): string {
  if (reason === 'pdf') return "You're logged in. Downloading your PDF.";
  if (reason === 'limit') return "You're logged in, with more translations for today.";
  return "You're logged in.";
}

// Runs after a correct code or Google, wherever the login was opened from.
export function completeLogin(email: string, reason: LoginReason) {
  const isNewAccount = !state.accountEmails.includes(email);

  update((current) => ({
    ...current,
    userEmail: email,
    accountEmails: isNewAccount ? [...current.accountEmails, email] : current.accountEmails,
    loginReason: null,
  }));

  // They logged in to subscribe, so there is nothing to ask.
  if (reason === 'email') {
    setSubscribed(true);
    showToast(SUBSCRIBED_MESSAGE);
    return;
  }

  if (isNewAccount) {
    update((current) => ({ ...current, emailQuestionReason: reason }));
    return;
  }

  showToast(loggedInMessage(reason));
}

export function answerEmailQuestion(wantsEmail: boolean) {
  const reason = state.emailQuestionReason;
  update((current) => ({ ...current, emailQuestionReason: null }));
  if (wantsEmail) setSubscribed(true);

  if (reason === 'pdf') {
    showToast(wantsEmail ? `PDF downloaded. ${SUBSCRIBED_MESSAGE}` : 'PDF downloaded.');
  } else if (wantsEmail) {
    showToast(SUBSCRIBED_MESSAGE);
  }
}

export function logOut() {
  update((current) => ({ ...current, userEmail: null }));
}

export function deleteAccount() {
  update((current) => ({
    ...current,
    userEmail: null,
    accountEmails: current.accountEmails.filter((email) => email !== current.userEmail),
    subscribedEmails: current.subscribedEmails.filter((email) => email !== current.userEmail),
  }));
}

// Subscriptions

export function setSubscribed(subscribed: boolean) {
  update((current) => {
    const email = current.userEmail;
    if (email === null) return current;

    const others = current.subscribedEmails.filter((subscribedEmail) => subscribedEmail !== email);
    return { ...current, subscribedEmails: subscribed ? [...others, email] : others };
  });
}

// Translation limits

export function spendTranslationTap(): { glossAllowed: boolean; contextAllowed: boolean } {
  const visitor = state.userEmail === null ? 'loggedOut' : 'loggedIn';
  const result = spendTap(state.usage, visitor, todayKey());
  update((current) => ({ ...current, usage: result.usage }));
  return { glossAllowed: result.glossAllowed, contextAllowed: result.contextAllowed };
}

// Feedback

export function openFeedback() {
  update((current) => ({ ...current, isFeedbackOpen: true }));
}

export function closeFeedback() {
  update((current) => ({ ...current, isFeedbackOpen: false }));
}

// Clears login, limits and accounts, so the next tester starts fresh.
export function resetPrototype() {
  update(() => ({ ...initialSavedState(), ...initialDialogState }));
}
