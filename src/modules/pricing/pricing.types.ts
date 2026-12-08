/** Mirrors the server's public pricing DTOs (`pricing.service.ts#publicRegion/publicPlan`). Money is integer minor units + a ready-made `display` string. */
export type RegionCode = "NG" | "GH" | "GB" | "EU" | "US";
export type PlanId = "free" | "plus" | "gold";
export type DetectedBy = "request" | "geo-header" | "timezone" | "default";

export type PublicRegion = {
  code: RegionCode;
  label: string;
  shortLabel: string;
  flag: string;
  currency: string;
  symbol: string;
  note: string;
  /** What is actually charged for this region and whether billing is open there. */
  billing: { currency: string; available: boolean };
};

export type PublicPlan = {
  id: PlanId;
  name: string;
  tagline: string;
  features: string[];
  highlighted: boolean;
  cadence: string;
  price: { amountMinor: number; currency: string; symbol: string; display: string };
  billing: { currency: string; amountMinor: number | null; display: string | null; available: boolean };
};

export type PricingResult = { region: PublicRegion; detectedBy: DetectedBy; plans: PublicPlan[] };
