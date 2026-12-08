import type { InvestorsUiState } from "./investors.slice";
import type { InvestorFilters, InvestorListArgs } from "./investors.types";

export const INVESTORS_PAGE_SIZE = 15;

/** UI state → server filters. Shared by the list and the CSV export so they always agree. */
export function toFilters(ui: Pick<InvestorsUiState, "search" | "status" | "demo">): InvestorFilters {
  const search = ui.search.trim();
  return {
    search: search || undefined,
    status: ui.status === "all" ? undefined : ui.status,
    wantsDemo: ui.demo === "all" ? undefined : ui.demo === "yes",
  };
}

export const toListArgs = (ui: InvestorsUiState): InvestorListArgs => ({ ...toFilters(ui), page: ui.page, limit: INVESTORS_PAGE_SIZE });
