import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { makeStore } from "@/store/store";
import { registerAuthBridge } from "@/core/api/auth-bridge";
import { waitlistApi } from "../waitlist.api";
import type { WaitlistEntry, WaitlistListArgs } from "../waitlist.types";

const entry = (over: Partial<WaitlistEntry> = {}): WaitlistEntry => ({
  id: "w1", clientId: null, email: "ada@example.com", tier: "plus", country: "Nigeria", status: "new", source: "landing_page",
  rev: 1, createdAt: "2026-12-01T10:00:00.000Z", updatedAt: "2026-12-01T10:00:00.000Z", ...over,
});

const page = { page: 1, limit: 15, total: 31, totalPages: 3 };
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
const list = (items: WaitlistEntry[]) => json(200, { success: true, data: items, meta: page });
const fail = (status: number, code: string, message: string, details?: unknown) => json(status, { success: false, error: { code, message, details } });

const args: WaitlistListArgs = { page: 1, limit: 15, status: "new" };

let fetchMock: ReturnType<typeof vi.fn>;
const requests = () => fetchMock.mock.calls.map((c) => c[0] as Request);
const rowOf = (store: ReturnType<typeof makeStore>) => waitlistApi.endpoints.getWaitlist.select(args)(store.getState()).data?.items[0];

beforeEach(() => {
  fetchMock = vi.fn(async () => list([entry()]));
  vi.stubGlobal("fetch", fetchMock);
  registerAuthBridge({ getAccessToken: () => "admin-token", refresh: async () => false, onAuthFailure: () => {} });
});
afterEach(() => {
  registerAuthBridge(null);
  vi.unstubAllGlobals();
});

describe("public signup", () => {
  it("posts the form without credentials and returns the server confirmation", async () => {
    fetchMock.mockResolvedValue(json(201, { success: true, data: { joined: true, email: "ada@example.com", tier: "plus", country: "Nigeria" } }));
    const store = makeStore();
    const res = await store.dispatch(waitlistApi.endpoints.joinWaitlist.initiate({ email: "ada@example.com", tier: "plus", country: "Nigeria" })).unwrap();

    expect(res).toEqual({ joined: true, email: "ada@example.com", tier: "plus", country: "Nigeria" });
    const req = requests()[0];
    expect(new URL(req.url).pathname).toBe("/api/v1/waitlist");
    expect(req.method).toBe("POST");
    expect(req.headers.get("Authorization")).toBeNull();
    expect(await req.json()).toEqual({ email: "ada@example.com", tier: "plus", country: "Nigeria" });
  });

  it("exposes server validation details for the form", async () => {
    fetchMock.mockResolvedValue(fail(422, "VALIDATION_ERROR", "Validation failed", [{ path: "email", message: "Enter a valid email address" }]));
    const store = makeStore();
    await expect(store.dispatch(waitlistApi.endpoints.joinWaitlist.initiate({ email: "nope", tier: "plus", country: "Nigeria" })).unwrap()).rejects.toMatchObject({
      status: 422, code: "VALIDATION_ERROR", details: [{ path: "email", message: "Enter a valid email address" }],
    });
  });

  it("reports rate limiting with the retry hint", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ success: false, error: { code: "TOO_MANY_REQUESTS", message: "Too many signups from this network — try again later" } }), { status: 429, headers: { "content-type": "application/json", "Retry-After": "600" } }));
    const store = makeStore();
    await expect(store.dispatch(waitlistApi.endpoints.joinWaitlist.initiate({ email: "a@b.co", tier: "plus", country: "Nigeria" })).unwrap()).rejects.toMatchObject({ status: 429, retryAfterSeconds: 600 });
  });
});

describe("admin list", () => {
  it("sends filters as query params with the admin token and returns items plus pagination", async () => {
    const store = makeStore();
    const data = await store.dispatch(waitlistApi.endpoints.getWaitlist.initiate({ page: 2, limit: 15, search: "ada", tier: "gold", status: undefined })).unwrap();

    expect(data.items).toHaveLength(1);
    expect(data.page).toEqual(page);
    const req = requests()[0];
    const url = new URL(req.url);
    expect(url.pathname).toBe("/api/v1/admin/waitlist");
    expect(Object.fromEntries(url.searchParams)).toEqual({ page: "2", limit: "15", search: "ada", tier: "gold" });
    expect(req.headers.get("Authorization")).toBe("Bearer admin-token");
  });

  it("different filters are different cache entries (no cross-contamination)", async () => {
    const store = makeStore();
    await store.dispatch(waitlistApi.endpoints.getWaitlist.initiate({ page: 1, limit: 15 })).unwrap();
    await store.dispatch(waitlistApi.endpoints.getWaitlist.initiate({ page: 1, limit: 15, status: "invited" })).unwrap();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("loads the country facets", async () => {
    fetchMock.mockResolvedValue(json(200, { success: true, data: { countries: ["Ghana", "Nigeria"] } }));
    const store = makeStore();
    const res = await store.dispatch(waitlistApi.endpoints.getWaitlistFacets.initiate()).unwrap();
    expect(res.countries).toEqual(["Ghana", "Nigeria"]);
  });
});

describe("admin actions", () => {
  it("shows a status change immediately, then settles on the server's answer", async () => {
    const store = makeStore();
    await store.dispatch(waitlistApi.endpoints.getWaitlist.initiate(args)).unwrap();

    let resolvePatch!: (r: Response) => void;
    fetchMock.mockImplementationOnce(() => new Promise<Response>((r) => (resolvePatch = r)));
    fetchMock.mockImplementation(async () => list([entry({ status: "invited", rev: 2 })])); // refetch after invalidation

    const pending = store.dispatch(waitlistApi.endpoints.updateWaitlistEntry.initiate({ id: "w1", patch: { status: "invited" } }));
    await vi.waitFor(() => expect(rowOf(store)?.status).toBe("invited")); // optimistic, before the server answered

    resolvePatch(json(200, { success: true, data: entry({ status: "invited", rev: 2 }) }));
    await pending;
    const patchReq = requests().find((r) => r.method === "PATCH")!;
    expect(new URL(patchReq.url).pathname).toBe("/api/v1/admin/waitlist/w1");
    expect(await patchReq.json()).toEqual({ status: "invited" });
    await vi.waitFor(() => expect(rowOf(store)?.rev).toBe(2));
  });

  it("rolls the change back when the server refuses it", async () => {
    const store = makeStore();
    await store.dispatch(waitlistApi.endpoints.getWaitlist.initiate(args)).unwrap();

    let resolvePatch!: (r: Response) => void;
    fetchMock.mockImplementationOnce(() => new Promise<Response>((r) => (resolvePatch = r)));
    fetchMock.mockImplementation(async () => list([entry()])); // authoritative data after the failure

    const pending = store.dispatch(waitlistApi.endpoints.updateWaitlistEntry.initiate({ id: "w1", patch: { status: "converted" } }));
    await vi.waitFor(() => expect(rowOf(store)?.status).toBe("converted"));

    resolvePatch(fail(404, "NOT_FOUND", "Waitlist entry not found"));
    const result = await pending;
    expect("error" in result && result.error).toMatchObject({ status: 404, code: "NOT_FOUND" });
    await vi.waitFor(() => expect(rowOf(store)?.status).toBe("new"));
  });

  it("removes an entry and refetches the affected lists", async () => {
    const store = makeStore();
    await store.dispatch(waitlistApi.endpoints.getWaitlist.initiate(args)).unwrap();
    fetchMock.mockClear();
    fetchMock.mockImplementation(async (req: Request) => (req.method === "DELETE" ? json(200, { success: true, data: { removed: true } }) : list([])));

    await store.dispatch(waitlistApi.endpoints.removeWaitlistEntry.initiate({ id: "w1" })).unwrap();

    expect(requests()[0].method).toBe("DELETE");
    await vi.waitFor(() => expect(waitlistApi.endpoints.getWaitlist.select(args)(store.getState()).data?.items).toEqual([]));
  });

  it("exports CSV as text using the same filters", async () => {
    fetchMock.mockResolvedValue(new Response("Email,Tier\nada@example.com,plus", { status: 200, headers: { "content-type": "text/csv" } }));
    const store = makeStore();
    const csv = await store.dispatch(waitlistApi.endpoints.exportWaitlistCsv.initiate({ status: "new", country: "Nigeria" })).unwrap();

    expect(csv).toContain("ada@example.com");
    const url = new URL(requests()[0].url);
    expect(url.pathname).toBe("/api/v1/admin/waitlist/export.csv");
    expect(Object.fromEntries(url.searchParams)).toEqual({ status: "new", country: "Nigeria" });
  });
});
