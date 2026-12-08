import { describe, expect, it } from "vitest";
import { pricingSlice, regionSelected, selectSelectedRegion } from "../pricing.slice";

describe("pricingSlice", () => {
  it("starts with no explicit choice and records the selection", () => {
    const initial = pricingSlice.reducer(undefined, { type: "@@init" });
    expect(selectSelectedRegion({ pricing: initial })).toBeNull();
    expect(selectSelectedRegion({ pricing: pricingSlice.reducer(initial, regionSelected("GH")) })).toBe("GH");
  });
});
