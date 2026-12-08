import { describe, expect, it } from "vitest";
import { resolvePricingView } from "../pricing.view";
import type { PricingResult, PublicRegion } from "../pricing.types";

const region = (code: PublicRegion["code"], currency: string): PublicRegion => ({
  code, label: code, shortLabel: code, flag: "", currency, symbol: "", note: "", billing: { currency, available: true },
});
const result = (code: PublicRegion["code"], currency: string): PricingResult => ({ region: region(code, currency), detectedBy: "default", plans: [] });

const NG = result("NG", "NGN");
const GB = result("GB", "GBP");

describe("resolvePricingView", () => {
  it("is null until the bootstrap data exists", () => {
    expect(resolvePricingView({ base: undefined, selected: null, override: undefined })).toBeNull();
  });

  it("shows the detected region when nothing was chosen", () => {
    const v = resolvePricingView({ base: NG, selected: null, override: undefined })!;
    expect(v.region.code).toBe("NG");
    expect(v.activeCode).toBe("NG");
  });

  it("ignores a stale override when the detected region is chosen again", () => {
    const v = resolvePricingView({ base: NG, selected: "NG", override: GB })!;
    expect(v.region.code).toBe("NG");
  });

  it("shows the chosen region's prices once they arrive", () => {
    const v = resolvePricingView({ base: NG, selected: "GB", override: GB })!;
    expect(v.region.code).toBe("GB");
    expect(v.activeCode).toBe("GB");
  });

  it("keeps the current prices but highlights the new choice while loading", () => {
    const v = resolvePricingView({ base: NG, selected: "GB", override: undefined })!;
    expect(v.region.code).toBe("NG");
    expect(v.activeCode).toBe("GB");
  });
});
