import { describe, expect, it } from "vitest";
import { filterChanged, initialInvestorsUiState, investorsSlice, pageChanged } from "../investors.slice";

const reduce = investorsSlice.reducer;

describe("investorsSlice", () => {
  it("changing any filter returns to page 1", () => {
    let s = reduce(initialInvestorsUiState, pageChanged(3));
    s = reduce(s, filterChanged({ key: "demo", value: "yes" }));
    expect(s).toMatchObject({ demo: "yes", page: 1 });
    s = reduce(reduce(s, pageChanged(2)), filterChanged({ key: "status", value: "committed" }));
    expect(s).toMatchObject({ status: "committed", page: 1 });
  });

  it("never goes below page 1", () => {
    expect(reduce(initialInvestorsUiState, pageChanged(0)).page).toBe(1);
  });
});
