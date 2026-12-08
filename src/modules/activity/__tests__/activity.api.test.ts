import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { makeStore } from "@/store/store";
import { registerAuthBridge } from "@/core/api/auth-bridge";
import { activityApi } from "../activity.api";
import { waitlistApi } from "@/modules/waitlist/waitlist.api";
import type { ActivityEvent } from "../activity.types";

const event = (over: Partial<ActivityEvent> = {}): ActivityEvent => ({
  id: "a1", type: "waitlist_joined", summary: "ada@example.com joined the waitlist for Match+ · Nigeria", actor: "ada@example.com", createdAt: "2026-12-05T09:00:00.000Z", ...over,
});
const page = { page: 1, limit: 25, total: 1, totalPages: 1 };
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
const list = (items: ActivityEvent[]) => json(200, { success: true, data: items, meta: page });

let fetchMock: ReturnType<typeof vi.fn>;
const requests = () => fetchMock.mock.calls.map((c) => c[0] as Request);

beforeEach(() => {
  fetchMock = vi.fn(async () => list([event()]));
  vi.stubGlobal("fetch", fetchMock);
  registerAuthBridge({ getAccessToken: () => "admin-token", refresh: async () => false, onAuthFailure: () => {} });
});
afterEach(() => {
  registerAuthBridge(null);
  vi.unstubAllGlobals();
});

describe("activity feed", () => {
  it("sends filters with the admin token and returns items plus pagination", async () => {
    const store = makeStore();
    const data = await store.dispatch(activityApi.endpoints.getActivity.initiate({ page: 2, limit: 25, type: "admin_login", search: "ada" })).unwrap();

    expect(data.items[0].actor).toBe("ada@example.com");
    expect(data.page).toEqual(page);
    const req = requests()[0];
    const url = new URL(req.url);
    expect(url.pathname).toBe("/api/v1/admin/activity");
    expect(Object.fromEntries(url.searchParams)).toEqual({ page: "2", limit: "25", type: "admin_login", search: "ada" });
    expect(req.headers.get("Authorization")).toBe("Bearer admin-token");
  });

  it("refetches after a waitlist change so the feed shows the new event", async () => {
    const store = makeStore();
    const args = { page: 1, limit: 25 };
    await store.dispatch(activityApi.endpoints.getActivity.initiate(args)).unwrap();
    fetchMock.mockClear();
    fetchMock.mockImplementation(async (req: Request) =>
      req.method === "DELETE" ? json(200, { success: true, data: { removed: true } }) : list([event({ id: "a2", type: "waitlist_status_changed" })]),
    );

    await store.dispatch(waitlistApi.endpoints.removeWaitlistEntry.initiate({ id: "w1" })).unwrap();

    await vi.waitFor(() => expect(activityApi.endpoints.getActivity.select(args)(store.getState()).data?.items[0].id).toBe("a2"));
  });

  it("exports CSV as text using the same filters", async () => {
    fetchMock.mockResolvedValue(new Response("Time,Event\n2026-12-05,waitlist_joined", { status: 200, headers: { "content-type": "text/csv" } }));
    const store = makeStore();
    const csv = await store.dispatch(activityApi.endpoints.exportActivityCsv.initiate({ type: "user_login" })).unwrap();

    expect(csv).toContain("waitlist_joined");
    const url = new URL(requests()[0].url);
    expect(url.pathname).toBe("/api/v1/admin/activity/export.csv");
    expect(Object.fromEntries(url.searchParams)).toEqual({ type: "user_login" });
  });
});
