import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { makeStore } from "@/store/store";
import { registerAuthBridge } from "@/core/api/auth-bridge";
import { planInterestApi } from "@/modules/plan-interest/plan-interest.api";
import { createStoreVisitReporter } from "../tracking";
import { visitsApi } from "../visits.api";

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
const accepted = () => json(202, { success: true, data: { accepted: true } });

let fetchMock: ReturnType<typeof vi.fn>;
const requests = () => fetchMock.mock.calls.map((c) => c[0] as Request);

beforeEach(() => {
  fetchMock = vi.fn(async () => accepted());
  vi.stubGlobal("fetch", fetchMock);
  // A signed-in admin browsing the public site must not leak their token into analytics beacons.
  registerAuthBridge({ getAccessToken: () => "admin-token", refresh: async () => false, onAuthFailure: () => {} });
});
afterEach(() => {
  registerAuthBridge(null);
  vi.unstubAllGlobals();
});

describe("visit beacons", () => {
  it("posts one view without credentials", async () => {
    const store = makeStore();
    const item = { path: "/", sessionId: "vsess_1", referrerUrl: "https://www.google.com/", country: "Nigeria", occurredAt: "2026-12-05T10:00:00.000Z" };
    const res = await store.dispatch(visitsApi.endpoints.trackVisit.initiate(item)).unwrap();

    expect(res).toEqual({ accepted: true });
    const req = requests()[0];
    expect(new URL(req.url).pathname).toBe("/api/v1/visits");
    expect(req.headers.get("Authorization")).toBeNull();
    expect(await req.json()).toEqual(item);
  });

  it("posts a batch in the server's `{ visits: [...] }` shape", async () => {
    fetchMock.mockResolvedValue(json(202, { success: true, data: { received: 2, recorded: 1 } }));
    const store = makeStore();
    const res = await store.dispatch(visitsApi.endpoints.trackVisitBatch.initiate({ visits: [{ path: "/a" }, { path: "/b" }] })).unwrap();

    expect(res).toEqual({ received: 2, recorded: 1 });
    expect(new URL(requests()[0].url).pathname).toBe("/api/v1/visits/batch");
    expect(await requests()[0].json()).toEqual({ visits: [{ path: "/a" }, { path: "/b" }] });
  });

  it("does not keep beacon results in the store", async () => {
    const store = makeStore();
    const reporter = createStoreVisitReporter(store);
    await reporter.report({ path: "/" });
    await reporter.report({ path: "/pricing" });
    expect(Object.keys(store.getState().api.mutations)).toHaveLength(0);
  });
});

describe("store-wired reporter", () => {
  it("surfaces transport errors so the reporter can queue", async () => {
    const ls = new Map<string, string>();
    vi.stubGlobal("localStorage", { getItem: (k: string) => ls.get(k) ?? null, setItem: (k: string, val: string) => void ls.set(k, val), removeItem: (k: string) => void ls.delete(k) });
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));

    const store = makeStore();
    await createStoreVisitReporter(store).report({ path: "/pricing", occurredAt: "2026-12-05T10:00:00.000Z" });

    expect(JSON.parse(ls.get("mym_visit_queue_v1")!)).toEqual([{ path: "/pricing", occurredAt: "2026-12-05T10:00:00.000Z" }]);
  });
});

describe("plan interest beacon", () => {
  it("posts the chosen plan and region without credentials", async () => {
    const store = makeStore();
    await store.dispatch(planInterestApi.endpoints.reportPlanInterest.initiate({ plan: "plus", region: "GB", sessionId: "vsess_1" })).unwrap();

    const req = requests()[0];
    expect(new URL(req.url).pathname).toBe("/api/v1/plans/interest");
    expect(req.headers.get("Authorization")).toBeNull();
    expect(await req.json()).toEqual({ plan: "plus", region: "GB", sessionId: "vsess_1" });
  });
});
