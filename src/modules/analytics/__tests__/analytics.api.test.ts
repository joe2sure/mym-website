import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { makeStore } from "@/store/store";
import { registerAuthBridge } from "@/core/api/auth-bridge";
import { analyticsApi } from "../analytics.api";
import { investorsApi } from "@/modules/investors/investors.api";
import type { Overview } from "../analytics.types";

const overview = (totalWaitlist: number): Overview => ({
  generatedAt: "2026-12-05T10:00:00.000Z",
  rangeDays: 30,
  timeZone: "Africa/Lagos",
  summary: { totalVisits: 100, uniqueSessions: 40, visitsThisWeek: 12, totalWaitlist, waitlistThisWeek: 3, converted: 1, totalInvestors: 5, demoRequests: 2, conversionRate: 7.5 },
  visitsSeries: [{ date: "2026-12-05", label: "Dec 5", count: 4 }],
  waitlistGrowth: [{ date: "2026-12-05", label: "Dec 5", total: totalWaitlist }],
  tiers: [{ tier: "plus", label: "Match+", count: 3, pct: 100 }],
  waitlistCountries: [{ country: "Nigeria", count: 3, pct: 100 }],
  visitorCountries: [{ country: "Nigeria", count: 40, pct: 100 }],
  investorPipeline: [{ status: "new", label: "New", count: 5 }],
});

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
const ok = (data: unknown) => json(200, { success: true, data });

let fetchMock: ReturnType<typeof vi.fn>;
const requests = () => fetchMock.mock.calls.map((c) => c[0] as Request);
const args = { days: 30, tz: "Africa/Lagos", topCountries: 8 };

beforeEach(() => {
  fetchMock = vi.fn(async () => ok(overview(3)));
  vi.stubGlobal("fetch", fetchMock);
  registerAuthBridge({ getAccessToken: () => "admin-token", refresh: async () => false, onAuthFailure: () => {} });
});
afterEach(() => {
  registerAuthBridge(null);
  vi.unstubAllGlobals();
});

describe("analytics overview", () => {
  it("loads the whole dashboard in one authenticated call, passing the window and the admin's time zone", async () => {
    const store = makeStore();
    const data = await store.dispatch(analyticsApi.endpoints.getOverview.initiate(args)).unwrap();

    expect(data.summary.conversionRate).toBe(7.5);
    expect(data.visitsSeries).toHaveLength(1);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const req = requests()[0];
    const url = new URL(req.url);
    expect(url.pathname).toBe("/api/v1/admin/analytics/overview");
    expect(Object.fromEntries(url.searchParams)).toEqual({ days: "30", tz: "Africa/Lagos", topCountries: "8" });
    expect(req.headers.get("Authorization")).toBe("Bearer admin-token");
  });

  it("refreshes after an investor change so the pipeline and totals stay current", async () => {
    const store = makeStore();
    await store.dispatch(analyticsApi.endpoints.getOverview.initiate(args)).unwrap();
    fetchMock.mockClear();
    fetchMock.mockImplementation(async (req: Request) => (req.method === "DELETE" ? ok({ removed: true }) : ok(overview(9))));

    await store.dispatch(investorsApi.endpoints.removeInvestor.initiate({ id: "i1" })).unwrap();

    await vi.waitFor(() => expect(analyticsApi.endpoints.getOverview.select(args)(store.getState()).data?.summary.totalWaitlist).toBe(9));
  });

  it("surfaces an authorisation failure as a normalised error", async () => {
    fetchMock.mockResolvedValue(json(403, { success: false, error: { code: "FORBIDDEN", message: "Admin access required" } }));
    const store = makeStore();
    await expect(store.dispatch(analyticsApi.endpoints.getOverview.initiate(args)).unwrap()).rejects.toMatchObject({ status: 403, code: "FORBIDDEN" });
  });
});
