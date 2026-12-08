"use client";

import { useCallback } from "react";
import { browserTimeZone } from "@/modules/public";
import { countryHintFromTimeZone, getOrCreateVisitorSessionId } from "@/modules/visits";
import type { PlanId, RegionCode } from "@/modules/pricing";
import { useAppStore } from "@/store/hooks";
import { planInterestApi } from "./plan-interest.api";

/** Returns a function that reports a plan click. Best-effort by design: it never throws and never blocks the click. */
export function useReportPlanInterest() {
  const store = useAppStore();
  return useCallback(
    (plan: PlanId, region?: RegionCode) => {
      void store
        .dispatch(
          planInterestApi.endpoints.reportPlanInterest.initiate(
            {
              plan,
              region,
              country: countryHintFromTimeZone(browserTimeZone()),
              sessionId: getOrCreateVisitorSessionId(),
              occurredAt: new Date().toISOString(),
            },
            { track: false },
          ),
        )
        .catch(() => undefined);
    },
    [store],
  );
}
