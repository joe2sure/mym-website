/** Public API of the pricing module — import from "@/modules/pricing". */
export { usePricing } from "./use-pricing";
export { pricingSlice, regionSelected, selectSelectedRegion } from "./pricing.slice";
export type { PricingResult, PublicPlan, PublicRegion, RegionCode, PlanId, DetectedBy } from "./pricing.types";
