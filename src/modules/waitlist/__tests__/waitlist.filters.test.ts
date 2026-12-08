import { describe, expect, it } from "vitest";
import { initialWaitlistUiState } from "../waitlist.slice";
import { toFilters, toListArgs, WAITLIST_PAGE_SIZE } from "../waitlist.filters";

describe("waitlist filters", () => {
  it("sends no filters for the untouched UI state", () => {
    expect(toListArgs(initialWaitlistUiState)).toEqual({ search: undefined, tier: undefined, status: undefined, country: undefined, page: 1, limit: WAITLIST_PAGE_SIZE });
  });

  it("maps chosen filters and trims the search", () => {
    const ui = { ...initialWaitlistUiState, search: "  ada@ ", tier: "gold" as const, status: "invited" as const, country: "Ghana", page: 3 };
    expect(toListArgs(ui)).toEqual({ search: "ada@", tier: "gold", status: "invited", country: "Ghana", page: 3, limit: 15 });
  });

  it("treats a blank search as no search, and the export uses the same filters without paging", () => {
    expect(toFilters({ ...initialWaitlistUiState, search: "   " }).search).toBeUndefined();
    expect(toFilters({ ...initialWaitlistUiState, tier: "plus" })).not.toHaveProperty("page");
  });
});
