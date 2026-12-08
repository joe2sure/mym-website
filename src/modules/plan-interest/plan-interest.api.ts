import { api } from "@/core/api/api";
import type { PlanId, RegionCode } from "@/modules/pricing";

/** "This visitor chose this plan card" — demand signal for the admin analytics. */
export type PlanInterestRequest = {
  plan: PlanId;
  /** The pricing region the visitor was looking at. */
  region?: RegionCode;
  country?: string;
  sessionId?: string;
  occurredAt?: string;
};

export const planInterestApi = api.injectEndpoints({
  endpoints: (build) => ({
    /** Public beacon; answers 202 identically whether stored, de-duplicated (once per session + plan) or ignored. */
    reportPlanInterest: build.mutation<{ accepted: true }, PlanInterestRequest>({
      query: (body) => ({ url: "/plans/interest", method: "POST", body, skipAuth: true }),
    }),
  }),
});
