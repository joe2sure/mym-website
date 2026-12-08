import type { WaitlistUiState } from "./waitlist.slice";
import type { WaitlistFilters, WaitlistListArgs } from "./waitlist.types";

export const WAITLIST_PAGE_SIZE = 15;

/** UI state → server filters ("all" and blank search mean "no filter"). Shared by the list and the CSV export so they always agree. */
export function toFilters(ui: Pick<WaitlistUiState, "search" | "tier" | "status" | "country">): WaitlistFilters {
  const search = ui.search.trim();
  return {
    search: search || undefined,
    tier: ui.tier === "all" ? undefined : ui.tier,
    status: ui.status === "all" ? undefined : ui.status,
    country: ui.country === "all" ? undefined : ui.country,
  };
}

export const toListArgs = (ui: WaitlistUiState): WaitlistListArgs => ({ ...toFilters(ui), page: ui.page, limit: WAITLIST_PAGE_SIZE });
