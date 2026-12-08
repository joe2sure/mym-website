import { api } from "@/core/api/api";
import { setTokens } from "./token-storage";
import { sessionStarted } from "./auth.slice";
import type { AuthResult, LoginRequest, PublicUser } from "./types";

/** Credential exchange: tokens go to storage and the user into Redux the moment the server answers. */
const onSessionIssued = async (
  { dispatch, queryFulfilled }: { dispatch: (a: ReturnType<typeof sessionStarted>) => unknown; queryFulfilled: Promise<{ data: AuthResult }> },
) => {
  try {
    const { data } = await queryFulfilled;
    setTokens(data);
    dispatch(sessionStarted(data.user));
  } catch {
    /* the error is exposed to the caller through the mutation result */
  }
};

export const authApi = api.injectEndpoints({
  endpoints: (build) => ({
    login: build.mutation<AuthResult, LoginRequest>({
      query: (body) => ({ url: "/auth/login", method: "POST", body, skipAuth: true }),
      onQueryStarted: (_arg, lifecycle) => onSessionIssued(lifecycle),
    }),
    /** Single-use refresh token → brand-new pair (rotation). Never retried via refresh itself (skipAuth). */
    refresh: build.mutation<AuthResult, { refreshToken: string }>({
      query: (body) => ({ url: "/auth/refresh", method: "POST", body, skipAuth: true }),
      onQueryStarted: (_arg, lifecycle) => onSessionIssued(lifecycle),
    }),
    logout: build.mutation<{ loggedOut: boolean }, { refreshToken: string }>({
      query: (body) => ({ url: "/auth/logout", method: "POST", body, skipAuth: true }),
    }),
    /** Always answers 202 with the same text, whether or not the email has an account. Emails a 6-digit code (valid ~10 min). */
    forgotPassword: build.mutation<{ requested: boolean; message: string }, { email: string }>({
      query: (body) => ({ url: "/auth/forgot-password", method: "POST", body, skipAuth: true }),
    }),
    /** Sets a new password with the emailed code. Every session of that account is revoked, so the person signs in again. */
    resetPassword: build.mutation<{ passwordReset: boolean; reauthenticate: boolean }, { email: string; code: string; newPassword: string }>({
      query: (body) => ({ url: "/auth/reset-password", method: "POST", body, skipAuth: true }),
    }),
    /** Needs the current password; on success every session (including this one) is revoked. */
    changePassword: build.mutation<{ passwordChanged: boolean; reauthenticate: boolean }, { currentPassword: string; newPassword: string }>({
      query: (body) => ({ url: "/auth/change-password", method: "POST", body }),
    }),
    logoutAll: build.mutation<{ loggedOut: boolean }, void>({
      query: () => ({ url: "/auth/logout-all", method: "POST" }),
    }),
    me: build.query<PublicUser, void>({
      query: () => ({ url: "/auth/me" }),
      providesTags: ["Session"],
    }),
  }),
});

export const { useLoginMutation, useMeQuery, useForgotPasswordMutation, useResetPasswordMutation, useChangePasswordMutation, useLogoutAllMutation } = authApi;
