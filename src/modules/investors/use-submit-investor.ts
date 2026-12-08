"use client";

import { useCallback } from "react";
import { getErrorMessage, getFieldErrors } from "@/core/api/errors";
import { useSubmitInvestorMutation } from "./investors.api";
import type { SubmitInvestorRequest, SubmitInvestorResult } from "./investors.types";

export type SubmitOutcome =
  | { ok: true; result: SubmitInvestorResult }
  | { ok: false; message: string; fieldErrors: Record<string, string> };

/** Public investor request. Resolves (never throws) so the form can show the confirmation or the server's reason. */
export function useSubmitInvestor() {
  const [mutate, { isLoading }] = useSubmitInvestorMutation();

  const submit = useCallback(
    async (input: SubmitInvestorRequest): Promise<SubmitOutcome> => {
      try {
        const result = await mutate({
          ...input,
          name: input.name.trim(),
          fund: input.fund.trim(),
          email: input.email.trim(),
          website: input.website || undefined,
        }).unwrap();
        return { ok: true, result };
      } catch (e) {
        return { ok: false, message: getErrorMessage(e, "Couldn't send your request. Please try again."), fieldErrors: getFieldErrors(e) };
      }
    },
    [mutate],
  );

  return { submit, isLoading };
}
