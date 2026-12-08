"use client";

import { useCallback } from "react";
import { api } from "@/core/api/api";
import { getErrorMessage } from "@/core/api/errors";
import { useAppSelector, useAppStore } from "@/store/hooks";
import { authApi, useLoginMutation } from "./auth.api";
import { sessionEnded, selectAuthStatus, selectCurrentUser } from "./auth.slice";
import type { LoginNotice } from "./auth.password";
import { setSignOutNotice } from "./sign-out-notice";
import { clearTokens, getRefreshToken } from "./token-storage";
import type { LoginRequest } from "./types";

export type LoginResult = { ok: true } | { ok: false; error: string };

export function useAuth() {
  const store = useAppStore();
  const status = useAppSelector(selectAuthStatus);
  const user = useAppSelector(selectCurrentUser);
  const [loginMutation] = useLoginMutation();

  const login = useCallback(
    async (input: LoginRequest): Promise<LoginResult> => {
      try {
        await loginMutation(input).unwrap();
        return { ok: true };
      } catch (e) {
        return { ok: false, error: getErrorMessage(e, "Could not sign in. Please try again.") };
      }
    },
    [loginMutation],
  );

  /** `notice` is shown on /login afterwards (e.g. "password-changed"). Safe to use directly as an onClick handler. */
  const logout = useCallback(async (opts?: { notice?: LoginNotice }) => {
    const refreshToken = getRefreshToken();
    setSignOutNotice(opts?.notice ?? null);
    // Sign out locally first so the UI reacts instantly, even if the server is unreachable.
    clearTokens();
    store.dispatch(sessionEnded());
    if (refreshToken) {
      try {
        await store.dispatch(authApi.endpoints.logout.initiate({ refreshToken })).unwrap();
      } catch {
        // Logout is idempotent server-side; a failure here must never keep the person signed in locally.
      }
    }
    store.dispatch(api.util.resetApiState());
  }, [store]);

  return { status, user, loading: status === "hydrating", isAuthenticated: status === "authenticated", login, logout };
}
