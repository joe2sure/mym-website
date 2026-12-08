"use client";

import { useCallback } from "react";
import { getErrorMessage, getFieldErrors } from "@/core/api/errors";
import { useJoinWaitlistMutation } from "./waitlist.api";
import type { JoinWaitlistRequest, JoinWaitlistResult } from "./waitlist.types";

export type JoinOutcome =
  | { ok: true; result: JoinWaitlistResult }
  | { ok: false; message: string; fieldErrors: Record<string, string> };

/** Public signup. Resolves (never throws) so the form can show either the confirmation or the server's reason. */
export function useJoinWaitlist() {
  const [mutate, { isLoading }] = useJoinWaitlistMutation();

  const join = useCallback(
    async (input: JoinWaitlistRequest): Promise<JoinOutcome> => {
      try {
        const result = await mutate({ ...input, email: input.email.trim(), website: input.website || undefined }).unwrap();
        return { ok: true, result };
      } catch (e) {
        return { ok: false, message: getErrorMessage(e, "Couldn't join the waitlist. Please try again."), fieldErrors: getFieldErrors(e) };
      }
    },
    [mutate],
  );

  return { join, isLoading };
}
