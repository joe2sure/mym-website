import type { PublicContent } from "@/modules/content";
import type { DetectedBy, PublicPlan, PublicRegion } from "@/modules/pricing";

/** `GET /public/bootstrap` — everything the landing page needs in one request. */
export type Bootstrap = {
  /** Changes only when pricing or content change (also exposed as the ETag). */
  version: string;
  detectedBy: DetectedBy;
  region: PublicRegion;
  regions: PublicRegion[];
  plans: PublicPlan[];
  content: PublicContent;
  /** Real, live counts (not demo content). */
  stats: { waitlistCount: number; countryCount: number };
};
