import type { InvestorStatus } from "@/modules/investors";
import type { Tier } from "@/modules/auth";

/** Mirrors `GET /admin/analytics/overview` (server `analytics.service.ts#computeOverview`). Everything is computed server-side. */
export type OverviewSummary = {
  totalVisits: number;
  uniqueSessions: number;
  visitsThisWeek: number;
  totalWaitlist: number;
  waitlistThisWeek: number;
  converted: number;
  totalInvestors: number;
  demoRequests: number;
  /** % of unique visitors who joined (organic signups only, capped at 100). */
  conversionRate: number;
};

export type DayCount = { date: string; label: string; count: number };
export type DayTotal = { date: string; label: string; total: number };
export type TierShare = { tier: Tier; label: string; count: number; pct: number };
export type CountryShare = { country: string; count: number; pct: number };
export type PipelineStage = { status: InvestorStatus; label: string; count: number };

export type Overview = {
  generatedAt: string;
  rangeDays: number;
  timeZone: string;
  summary: OverviewSummary;
  visitsSeries: DayCount[];
  waitlistGrowth: DayTotal[];
  tiers: TierShare[];
  waitlistCountries: CountryShare[];
  visitorCountries: CountryShare[];
  investorPipeline: PipelineStage[];
};

export type OverviewArgs = {
  /** Window length in days (the charts are titled "last 30 days"). */
  days: number;
  /** IANA zone that decides where one day ends and the next begins. */
  tz: string;
  topCountries: number;
};
