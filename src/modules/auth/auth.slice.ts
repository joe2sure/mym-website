import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { PublicUser } from "./types";

/**
 * `hydrating` = we have not yet asked the server whether a stored refresh token still works.
 * It is the initial state on the server AND the client so the first render matches (no hydration mismatch).
 */
export type AuthStatus = "hydrating" | "authenticated" | "anonymous";

export type AuthState = { status: AuthStatus; user: PublicUser | null };

const initialState: AuthState = { status: "hydrating", user: null };

export const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    sessionStarted(state, action: PayloadAction<PublicUser>) {
      state.status = "authenticated";
      state.user = action.payload;
    },
    sessionEnded(state) {
      state.status = "anonymous";
      state.user = null;
    },
  },
  selectors: {
    selectAuthStatus: (s) => s.status,
    selectCurrentUser: (s) => s.user,
    selectIsAdmin: (s) => s.user?.role === "admin",
  },
});

export const { sessionStarted, sessionEnded } = authSlice.actions;
export const { selectAuthStatus, selectCurrentUser, selectIsAdmin } = authSlice.selectors;
