"use client";

import { useCallback } from "react";
import { getErrorMessage, getFieldErrors } from "@/core/api/errors";
import { useChangePasswordMutation, useForgotPasswordMutation, useLogoutAllMutation, useResetPasswordMutation } from "./auth.api";
import { useAuth } from "./use-auth";

export type PasswordOutcome<T = object> = ({ ok: true } & T) | { ok: false; message: string; fieldErrors: Record<string, string> };

const failure = (e: unknown, fallback: string): { ok: false; message: string; fieldErrors: Record<string, string> } => ({
  ok: false,
  message: getErrorMessage(e, fallback),
  fieldErrors: getFieldErrors(e),
});

/** Password recovery and account-security actions. Every function resolves (never throws) with an outcome the form can render. */
export function usePasswordActions() {
  const [forgot] = useForgotPasswordMutation();
  const [reset] = useResetPasswordMutation();
  const [change] = useChangePasswordMutation();
  const [logoutAllRequest] = useLogoutAllMutation();
  const { logout } = useAuth();

  const requestCode = useCallback(
    async (email: string): Promise<PasswordOutcome<{ message: string }>> => {
      try {
        const res = await forgot({ email: email.trim() }).unwrap();
        return { ok: true, message: res.message };
      } catch (e) {
        return failure(e, "Couldn't send a code. Please try again.");
      }
    },
    [forgot],
  );

  const resetWithCode = useCallback(
    async (input: { email: string; code: string; newPassword: string }): Promise<PasswordOutcome> => {
      try {
        await reset({ ...input, email: input.email.trim() }).unwrap();
        return { ok: true };
      } catch (e) {
        return failure(e, "Couldn't reset the password. Please try again.");
      }
    },
    [reset],
  );

  /** On success the server has revoked every session, so we also sign out locally. */
  const changePassword = useCallback(
    async (input: { currentPassword: string; newPassword: string }): Promise<PasswordOutcome> => {
      try {
        await change(input).unwrap();
      } catch (e) {
        return failure(e, "Couldn't change the password. Please try again.");
      }
      await logout({ notice: "password-changed" });
      return { ok: true };
    },
    [change, logout],
  );

  /** Signs out of every device. Only signs out locally once the server confirmed, so a failure never leaves other devices signed in unnoticed. */
  const signOutEverywhere = useCallback(async (): Promise<PasswordOutcome> => {
    try {
      await logoutAllRequest().unwrap();
    } catch (e) {
      return failure(e, "Couldn't sign out of your other devices. Please try again.");
    }
    await logout({ notice: "signed-out-everywhere" });
    return { ok: true };
  }, [logoutAllRequest, logout]);

  return { requestCode, resetWithCode, changePassword, signOutEverywhere };
}
