import { describe, expect, it } from "vitest";
import { filterChanged, initialWaitlistUiState, pageChanged, waitlistSlice } from "../waitlist.slice";

const reduce = waitlistSlice.reducer;

describe("waitlistSlice", () => {
  it("changing any filter returns to page 1", () => {
    let s = reduce(initialWaitlistUiState, pageChanged(4));
    expect(s.page).toBe(4);
    s = reduce(s, filterChanged({ key: "status", value: "invited" }));
    expect(s).toMatchObject({ status: "invited", page: 1 });
    s = reduce(reduce(s, pageChanged(2)), filterChanged({ key: "search", value: "ada" }));
    expect(s).toMatchObject({ search: "ada", page: 1 });
  });

  it("never goes below page 1", () => {
    expect(reduce(initialWaitlistUiState, pageChanged(0)).page).toBe(1);
    expect(reduce(initialWaitlistUiState, pageChanged(-3)).page).toBe(1);
  });
});
