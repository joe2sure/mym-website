import type { Tier } from "@/modules/auth";

/** Mirrors the server's waitlist DTOs (`waitlist.types.ts`, `waitlist.schemas.ts`). */
export const WAITLIST_STATUSES = ["new", "contacted", "invited", "converted"] as const;
export type WaitlistStatus = (typeof WAITLIST_STATUSES)[number];
export type WaitlistSource = "landing_page" | "referral" | "admin_manual";

export const WAITLIST_STATUS_LABEL: Record<WaitlistStatus, string> = { new: "New", contacted: "Contacted", invited: "Invited", converted: "Converted" };
export const TIERS: Tier[] = ["free", "plus", "gold"];
export const TIER_LABEL: Record<Tier, string> = { free: "Match", plus: "Match+", gold: "Match Gold" };

export type WaitlistEntry = {
  id: string;
  clientId: string | null;
  email: string;
  tier: Tier;
  country: string;
  status: WaitlistStatus;
  source: WaitlistSource;
  /** Revision counter for optimistic concurrency. */
  rev: number;
  createdAt: string;
  updatedAt: string;
};

export type JoinWaitlistRequest = {
  email: string;
  tier: Tier;
  /** Must be one of the server's supported country names. */
  country: string;
  /** Honeypot — real visitors never fill this. */
  website?: string;
};
export type JoinWaitlistResult = { joined: true; email: string; tier: Tier; country: string };

export type WaitlistFilters = {
  search?: string;
  tier?: Tier;
  status?: WaitlistStatus;
  country?: string;
};
export type WaitlistListArgs = WaitlistFilters & { page: number; limit: number; sort?: "createdAt" | "email"; order?: "asc" | "desc" };
export type WaitlistPatch = Partial<Pick<WaitlistEntry, "status" | "tier" | "country">>;
