import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { makeStore } from "@/store/store";
import { registerAuthBridge } from "@/core/api/auth-bridge";
import { investorsApi } from "../investors.api";
import type { InvestorLead, InvestorListArgs } from "../investors.types";

const lead = (over: Partial<InvestorLead> = {}): InvestorLead => ({
  id: "i1", clientId: null, name: "Kwame Owusu", fund: "EchoVC Partners", email: "kwame@echo.vc", requestedAmount: "$250k–$500k",
  wantsDemo: true, status: "new", rev: 1, createdAt: "2026-12-01T10:00:00.000Z", updatedAt: "2026-12-01T10:00:00.000Z", ...over,
});

const page = { page: 1, limit: 15, total: 1, totalPages: 1 };
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
const list = (items: InvestorLead[]) => json(200, { success: true, data: items, meta: page });

const args: InvestorListArgs = { page: 1, limit: 15 };
let fetchMock: ReturnType<typeof vi.fn>;
const requests = () => fetchMock.mock.calls.map((c) => c[0] as Request);
const rowOf = (store: ReturnType<typeof makeStore>) => investorsApi.endpoints.getInvestors.select(args)(store.getState()).data?.items[0];

beforeEach(() => {
  fetchMock = vi.fn(async () => list([lead()]));
  vi.stubGlobal("fetch", fetchMock);
  registerAuthBridge({ getAccessToken: () => "admin-token", refresh: async () => false, onAuthFailure: () => {} });
});
afterEach(() => {
  registerAuthBridge(null);
  vi.unstubAllGlobals();
});

describe("public investor request", () => {
  it("posts the form without credentials and returns the server confirmation", async () => {
    fetchMock.mockResolvedValue(json(201, { success: true, data: { submitted: true, name: "Kwame Owusu", wantsDemo: true } }));
    const store = makeStore();
    const body = { name: "Kwame Owusu", fund: "EchoVC Partners", email: "kwame@echo.vc", requestedAmount: "$250k–$500k" as const, wantsDemo: true };
    const res = await store.dispatch(investorsApi.endpoints.submitInvestor.initiate(body)).unwrap();

    expect(res).toEqual({ submitted: true, name: "Kwame Owusu", wantsDemo: true });
    const req = requests()[0];
    expect(new URL(req.url).pathname).toBe("/api/v1/investors");
    expect(req.headers.get("Authorization")).toBeNull();
    expect(await req.json()).toEqual(body);
  });

  it("exposes validation details and rate limits", async () => {
    fetchMock.mockResolvedValueOnce(json(422, { success: false, error: { code: "VALIDATION_ERROR", message: "Validation failed", details: [{ path: "email", message: "Enter a valid email address" }] } }));
    const store = makeStore();
    await expect(
      store.dispatch(investorsApi.endpoints.submitInvestor.initiate({ name: "A", fund: "B", email: "x", requestedAmount: "$5M+", wantsDemo: false })).unwrap(),
    ).rejects.toMatchObject({ status: 422, details: [{ path: "email" }] });
  });
});

describe("admin list", () => {
  it("serialises filters (including the boolean demo filter) and returns items plus pagination", async () => {
    const store = makeStore();
    const data = await store.dispatch(investorsApi.endpoints.getInvestors.initiate({ page: 2, limit: 15, search: "echo", status: "demo_scheduled", wantsDemo: false })).unwrap();

    expect(data.page).toEqual(page);
    const req = requests()[0];
    const url = new URL(req.url);
    expect(url.pathname).toBe("/api/v1/admin/investors");
    expect(Object.fromEntries(url.searchParams)).toEqual({ page: "2", limit: "15", search: "echo", status: "demo_scheduled", wantsDemo: "false" });
    expect(req.headers.get("Authorization")).toBe("Bearer admin-token");
  });
});

describe("admin actions", () => {
  it("shows a status change immediately, then settles on the server's answer", async () => {
    const store = makeStore();
    await store.dispatch(investorsApi.endpoints.getInvestors.initiate(args)).unwrap();

    let resolvePatch!: (r: Response) => void;
    fetchMock.mockImplementationOnce(() => new Promise<Response>((r) => (resolvePatch = r)));
    fetchMock.mockImplementation(async () => list([lead({ status: "demo_scheduled", rev: 2 })]));

    const pending = store.dispatch(investorsApi.endpoints.updateInvestor.initiate({ id: "i1", patch: { status: "demo_scheduled" } }));
    await vi.waitFor(() => expect(rowOf(store)?.status).toBe("demo_scheduled"));

    resolvePatch(json(200, { success: true, data: lead({ status: "demo_scheduled", rev: 2 }) }));
    await pending;
    const patchReq = requests().find((r) => r.method === "PATCH")!;
    expect(new URL(patchReq.url).pathname).toBe("/api/v1/admin/investors/i1");
    expect(await patchReq.json()).toEqual({ status: "demo_scheduled" });
    await vi.waitFor(() => expect(rowOf(store)?.rev).toBe(2));
  });

  it("rolls the change back when the server refuses it", async () => {
    const store = makeStore();
    await store.dispatch(investorsApi.endpoints.getInvestors.initiate(args)).unwrap();

    let resolvePatch!: (r: Response) => void;
    fetchMock.mockImplementationOnce(() => new Promise<Response>((r) => (resolvePatch = r)));
    fetchMock.mockImplementation(async () => list([lead()]));

    const pending = store.dispatch(investorsApi.endpoints.updateInvestor.initiate({ id: "i1", patch: { status: "passed" } }));
    await vi.waitFor(() => expect(rowOf(store)?.status).toBe("passed"));

    resolvePatch(json(403, { success: false, error: { code: "FORBIDDEN", message: "Not allowed" } }));
    const result = await pending;
    expect("error" in result && result.error).toMatchObject({ status: 403 });
    await vi.waitFor(() => expect(rowOf(store)?.status).toBe("new"));
  });

  it("removes a lead and refetches the list", async () => {
    const store = makeStore();
    await store.dispatch(investorsApi.endpoints.getInvestors.initiate(args)).unwrap();
    fetchMock.mockClear();
    fetchMock.mockImplementation(async (req: Request) => (req.method === "DELETE" ? json(200, { success: true, data: { removed: true } }) : list([])));

    await store.dispatch(investorsApi.endpoints.removeInvestor.initiate({ id: "i1" })).unwrap();

    expect(requests()[0].method).toBe("DELETE");
    await vi.waitFor(() => expect(investorsApi.endpoints.getInvestors.select(args)(store.getState()).data?.items).toEqual([]));
  });

  it("exports CSV as text using the same filters", async () => {
    fetchMock.mockResolvedValue(new Response("Name,Fund\nKwame Owusu,EchoVC Partners", { status: 200, headers: { "content-type": "text/csv" } }));
    const store = makeStore();
    const csv = await store.dispatch(investorsApi.endpoints.exportInvestorsCsv.initiate({ wantsDemo: true, status: "new" })).unwrap();

    expect(csv).toContain("EchoVC Partners");
    const url = new URL(requests()[0].url);
    expect(url.pathname).toBe("/api/v1/admin/investors/export.csv");
    expect(Object.fromEntries(url.searchParams)).toEqual({ wantsDemo: "true", status: "new" });
  });
});
