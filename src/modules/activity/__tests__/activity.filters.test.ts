import { describe, expect, it } from "vitest";
import { ACTIVITY_PAGE_SIZE, toFilters, toListArgs } from "../activity.filters";
import { activitySlice, filterChanged, initialActivityUiState, pageChanged } from "../activity.slice";

describe("activity filters", () => {
  it("sends no filters for the untouched UI state, at 25 per page", () => {
    expect(toListArgs(initialActivityUiState)).toEqual({ search: undefined, type: undefined, page: 1, limit: ACTIVITY_PAGE_SIZE });
    expect(ACTIVITY_PAGE_SIZE).toBe(25);
  });

  it("maps a chosen type and trims the search; the export carries no paging", () => {
    const f = toFilters({ search: "  ada@ ", type: "admin_login" });
    expect(f).toEqual({ search: "ada@", type: "admin_login" });
    expect(f).not.toHaveProperty("page");
  });
});

describe("activitySlice", () => {
  const reduce = activitySlice.reducer;
  it("changing a filter returns to page 1; never below page 1", () => {
    let s = reduce(initialActivityUiState, pageChanged(5));
    s = reduce(s, filterChanged({ key: "type", value: "user_login" }));
    expect(s).toMatchObject({ type: "user_login", page: 1 });
    expect(reduce(s, pageChanged(-2)).page).toBe(1);
  });
});
