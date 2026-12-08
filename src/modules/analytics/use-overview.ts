"use client";

import { browserTimeZone } from "@/modules/public";
import { useGetOverviewQuery } from "./analytics.api";

export const OVERVIEW_DAYS = 30;
export const OVERVIEW_TOP_COUNTRIES = 8;
const REFRESH_MS = 60_000;

/** Live snapshot: refreshes every minute and whenever the admin returns to the tab; day boundaries follow the admin's own time zone. */
export function useOverview() {
  return useGetOverviewQuery(
    { days: OVERVIEW_DAYS, tz: browserTimeZone() ?? "UTC", topCountries: OVERVIEW_TOP_COUNTRIES },
    { pollingInterval: REFRESH_MS, refetchOnFocus: true, refetchOnMountOrArgChange: 30 },
  );
}
