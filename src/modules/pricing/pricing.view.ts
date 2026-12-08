import type { PricingResult, PublicPlan, PublicRegion, RegionCode } from "./pricing.types";

export type PricingView = { region: PublicRegion; plans: PublicPlan[]; activeCode: RegionCode };

/**
 * Decides which pricing the page shows. Pure on purpose (easy to test).
 *  - nothing chosen, or the chosen region is the detected one → the bootstrap data
 *  - another region chosen → that region's data once it has arrived; until then keep showing what we have
 *    (the selector already highlights the new choice via `activeCode`, so the UI never feels stuck)
 */
export function resolvePricingView(input: { base: PricingResult | undefined; selected: RegionCode | null; override: PricingResult | undefined }): PricingView | null {
  const { base, selected, override } = input;
  if (!base) return null;
  const activeCode = selected ?? base.region.code;
  const useOverride = selected !== null && selected !== base.region.code && override !== undefined;
  const source = useOverride ? override : base;
  return { region: source.region, plans: source.plans, activeCode };
}
