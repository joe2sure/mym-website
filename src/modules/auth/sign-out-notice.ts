import type { LoginNotice } from "./auth.password";

/**
 * A one-shot message to show on /login after a sign-out. Navigation after sign-out is decided in ONE place
 * (ProtectedRoute reacting to the session ending); this hands it the reason so it doesn't race a second redirect.
 */
let pending: LoginNotice | null = null;

export const setSignOutNotice = (notice: LoginNotice | null): void => {
  pending = notice;
};

export function takeSignOutNotice(): LoginNotice | null {
  const n = pending;
  pending = null;
  return n;
}
