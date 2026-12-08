"use client";

import { useAuth } from "@/modules/auth";
import { getErrorMessage } from "@/core/api/errors";
import { CountryBreakdown, InvestorPipeline, KpiCard, TierBreakdown, VisitsChart, WaitlistGrowthChart } from "@/modules/admin";
import { useOverview } from "../use-overview";

const Skeleton = ({ className }: { className: string }) => <div aria-hidden className={`animate-pulse rounded-2xl bg-[var(--paper-line)]/60 ${className}`} />;

/** Admin landing page: everything below is one `/admin/analytics/overview` response. */
export function OverviewDashboard() {
  const { user } = useAuth();
  const { data, isLoading, isFetching, isError, error, refetch } = useOverview();
  const s = data?.summary;

  return (
    <div>
      <p className="section-label mb-2 text-[var(--flame-dim)]">Admin · Analytics</p>
      <h1 className="font-display text-3xl text-[var(--ink-text)]">Welcome back, {user?.name?.split(" ")[0]}.</h1>
      <p className="mt-2 max-w-lg text-[0.9rem] text-[var(--muted-on-paper)]">Live snapshot of site traffic, waitlist demand, and the investor pipeline.</p>
      {data && (
        <p className="mt-1 flex items-center gap-2 text-[0.72rem] text-[var(--muted-on-paper)]">
          Updated {new Date(data.generatedAt).toLocaleTimeString()}
          <button onClick={() => void refetch()} disabled={isFetching} className="font-semibold text-[var(--ink-text)] underline underline-offset-2 disabled:opacity-50">
            {isFetching ? "Refreshing…" : "Refresh"}
          </button>
        </p>
      )}

      {isError && !data && (
        <div role="alert" className="mt-8 rounded-2xl border border-[var(--paper-line)] bg-[var(--paper-soft)] p-8 text-center text-[0.9rem] text-[var(--muted-on-paper)]">
          {getErrorMessage(error, "Couldn't load the analytics.")}{" "}
          <button onClick={() => void refetch()} className="font-semibold text-[var(--ink-text)] underline underline-offset-2">
            Try again
          </button>
        </div>
      )}

      {isLoading && (
        <div className="mt-8 flex flex-col gap-6" aria-busy>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} className="h-28" />
            ))}
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            <Skeleton className="h-80" />
            <Skeleton className="h-80" />
          </div>
        </div>
      )}

      {data && s && (
        <>
          <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
            <KpiCard label="Site visits" value={s.totalVisits.toLocaleString()} sublabel={`${s.visitsThisWeek.toLocaleString()} this week · ${s.uniqueSessions.toLocaleString()} unique`} />
            <KpiCard label="Waitlist" value={s.totalWaitlist.toLocaleString()} sublabel={`${s.waitlistThisWeek.toLocaleString()} this week · ${s.converted.toLocaleString()} converted`} />
            <KpiCard label="Investor leads" value={s.totalInvestors.toLocaleString()} sublabel={`${s.demoRequests.toLocaleString()} demo requests`} />
            <KpiCard label="Visit → waitlist" value={`${s.conversionRate}%`} sublabel="of unique visitors joined" />
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <VisitsChart data={data.visitsSeries} />
            <WaitlistGrowthChart data={data.waitlistGrowth} />
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <TierBreakdown data={data.tiers} />
            <InvestorPipeline data={data.investorPipeline} />
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <CountryBreakdown title="Waitlist signups by country" data={data.waitlistCountries} />
            <CountryBreakdown title="Site visits by country" data={data.visitorCountries} />
          </div>
        </>
      )}
    </div>
  );
}
