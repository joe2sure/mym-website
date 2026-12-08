import { describe, expect, it } from "vitest";
import { INVESTORS_PAGE_SIZE, toFilters, toListArgs } from "../investors.filters";
import { initialInvestorsUiState } from "../investors.slice";

describe("investor filters", () => {
  it("sends no filters for the untouched UI state", () => {
    expect(toListArgs(initialInvestorsUiState)).toEqual({ search: undefined, status: undefined, wantsDemo: undefined, page: 1, limit: INVESTORS_PAGE_SIZE });
  });

  it("maps the demo dropdown to a real boolean (yes → true, no → false)", () => {
    expect(toFilters({ ...initialInvestorsUiState, demo: "yes" }).wantsDemo).toBe(true);
    expect(toFilters({ ...initialInvestorsUiState, demo: "no" }).wantsDemo).toBe(false);
  });

  it("trims the search and passes the status; the export filters carry no paging", () => {
    const f = toFilters({ ...initialInvestorsUiState, search: "  echo ", status: "demo_scheduled" });
    expect(f).toEqual({ search: "echo", status: "demo_scheduled", wantsDemo: undefined });
    expect(f).not.toHaveProperty("page");
  });
});
