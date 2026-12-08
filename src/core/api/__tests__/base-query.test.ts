import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { baseQuery } from "../base-query";
import { registerAuthBridge, type AuthBridge } from "../auth-bridge";

const ctx = () => ({
  signal: new AbortController().signal,
  abort: () => {},
  dispatch: vi.fn(),
  getState: () => ({}),
  extra: undefined,
  endpoint: "test",
  type: "query" as const,
  forced: false,
});

const json = (status: number, body: unknown, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", ...headers } });

const ok = <T,>(data: T, meta?: object) => json(200, { success: true, data, ...(meta ? { meta } : {}) });
const fail = (status: number, code: string, message: string) => json(status, { success: false, error: { code, message, requestId: "r1" } });

const sentRequests = (fetchMock: ReturnType<typeof vi.fn>) => fetchMock.mock.calls.map((c) => c[0] as Request);

let fetchMock: ReturnType<typeof vi.fn>;
beforeEach(() => {
  fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  registerAuthBridge(null);
  vi.unstubAllGlobals();
});

function bridge(overrides: Partial<AuthBridge> = {}): AuthBridge {
  return { getAccessToken: () => "tok-1", refresh: vi.fn().mockResolvedValue(false), onAuthFailure: vi.fn(), ...overrides };
}

describe("baseQuery · responses", () => {
  it("unwraps the success envelope", async () => {
    fetchMock.mockResolvedValue(ok({ hello: "world" }));
    const res = await baseQuery({ url: "/public/stats" }, ctx(), {});
    expect(res.data).toEqual({ hello: "world" });
    expect(res.error).toBeUndefined();
  });

  it("exposes pagination in meta.page", async () => {
    fetchMock.mockResolvedValue(ok([{ id: 1 }], { page: 2, limit: 15, total: 31, totalPages: 3 }));
    const res = await baseQuery({ url: "/admin/waitlist" }, ctx(), {});
    expect(res.data).toEqual([{ id: 1 }]);
    expect(res.meta?.page).toEqual({ page: 2, limit: 15, total: 31, totalPages: 3 });
  });

  it("passes text responses (CSV) through untouched", async () => {
    fetchMock.mockResolvedValue(new Response("a,b\n1,2", { status: 200, headers: { "content-type": "text/csv" } }));
    const res = await baseQuery({ url: "/admin/waitlist/export.csv", responseType: "text" }, ctx(), {});
    expect(res.data).toBe("a,b\n1,2");
  });

  it("normalises server failures", async () => {
    fetchMock.mockResolvedValue(fail(409, "CONFLICT", "Already exists"));
    const res = await baseQuery({ url: "/x", method: "POST", body: {} }, ctx(), {});
    expect(res.error).toMatchObject({ status: 409, code: "CONFLICT", message: "Already exists", requestId: "r1" });
  });

  it("normalises network failures", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
    const res = await baseQuery({ url: "/x" }, ctx(), {});
    expect(res.error).toMatchObject({ status: 0, code: "NETWORK_ERROR" });
  });
});

describe("baseQuery · request building", () => {
  it("drops empty query params and sends the rest", async () => {
    fetchMock.mockResolvedValue(ok([]));
    await baseQuery({ url: "/admin/waitlist", params: { page: 2, search: "", tier: undefined, status: "new", flag: false } }, ctx(), {});
    const url = new URL(sentRequests(fetchMock)[0].url);
    expect(url.searchParams.get("page")).toBe("2");
    expect(url.searchParams.get("status")).toBe("new");
    expect(url.searchParams.get("flag")).toBe("false");
    expect(url.searchParams.has("search")).toBe(false);
    expect(url.searchParams.has("tier")).toBe(false);
  });

  it("sends the JSON body for writes", async () => {
    fetchMock.mockResolvedValue(ok({}));
    await baseQuery({ url: "/waitlist", method: "POST", body: { email: "a@b.co" } }, ctx(), {});
    const req = sentRequests(fetchMock)[0];
    expect(req.method).toBe("POST");
    expect(await req.json()).toEqual({ email: "a@b.co" });
  });
});

describe("baseQuery · auth", () => {
  it("attaches the bearer token, and omits it for skipAuth requests", async () => {
    registerAuthBridge(bridge());
    fetchMock.mockResolvedValue(ok({}));
    await baseQuery({ url: "/auth/me" }, ctx(), {});
    await baseQuery({ url: "/auth/login", method: "POST", body: {}, skipAuth: true }, ctx(), {});
    const [authed, anon] = sentRequests(fetchMock);
    expect(authed.headers.get("Authorization")).toBe("Bearer tok-1");
    expect(anon.headers.get("Authorization")).toBeNull();
  });

  it("refreshes once on 401 and replays the request with the new token", async () => {
    let token = "old";
    const b = bridge({
      getAccessToken: () => token,
      refresh: vi.fn().mockImplementation(async () => {
        token = "new";
        return true;
      }),
    });
    registerAuthBridge(b);
    fetchMock.mockResolvedValueOnce(fail(401, "UNAUTHORIZED", "Expired")).mockResolvedValueOnce(ok({ id: "u1" }));

    const res = await baseQuery({ url: "/auth/me" }, ctx(), {});

    expect(res.data).toEqual({ id: "u1" });
    expect(b.refresh).toHaveBeenCalledTimes(1);
    expect(b.onAuthFailure).not.toHaveBeenCalled();
    const [first, second] = sentRequests(fetchMock);
    expect(first.headers.get("Authorization")).toBe("Bearer old");
    expect(second.headers.get("Authorization")).toBe("Bearer new");
  });

  it("signals auth failure when refresh is impossible", async () => {
    const b = bridge({ refresh: vi.fn().mockResolvedValue(false) });
    registerAuthBridge(b);
    fetchMock.mockResolvedValue(fail(401, "UNAUTHORIZED", "Expired"));

    const res = await baseQuery({ url: "/auth/me" }, ctx(), {});

    expect(res.error).toMatchObject({ status: 401, code: "UNAUTHORIZED" });
    expect(b.onAuthFailure).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("signals auth failure (and does not loop) when the refreshed token is rejected too", async () => {
    const b = bridge({ refresh: vi.fn().mockResolvedValue(true) });
    registerAuthBridge(b);
    fetchMock.mockResolvedValue(fail(401, "UNAUTHORIZED", "Nope"));

    const res = await baseQuery({ url: "/auth/me" }, ctx(), {});

    expect(res.error?.status).toBe(401);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(b.refresh).toHaveBeenCalledTimes(1);
    expect(b.onAuthFailure).toHaveBeenCalledTimes(1);
  });

  it("never tries to refresh for skipAuth requests (e.g. wrong password on login)", async () => {
    const b = bridge();
    registerAuthBridge(b);
    fetchMock.mockResolvedValue(fail(401, "UNAUTHORIZED", "Incorrect email or password."));

    const res = await baseQuery({ url: "/auth/login", method: "POST", body: {}, skipAuth: true }, ctx(), {});

    expect(res.error).toMatchObject({ status: 401, message: "Incorrect email or password." });
    expect(b.refresh).not.toHaveBeenCalled();
    expect(b.onAuthFailure).not.toHaveBeenCalled();
  });
});

describe("baseQuery · idempotency", () => {
  it("adds a UUID Idempotency-Key and reuses it when the request is replayed after a refresh", async () => {
    registerAuthBridge(bridge({ refresh: vi.fn().mockResolvedValue(true) }));
    fetchMock.mockResolvedValueOnce(fail(401, "UNAUTHORIZED", "Expired")).mockResolvedValueOnce(ok({}));

    await baseQuery({ url: "/admin/waitlist", method: "POST", body: {}, idempotent: true }, ctx(), {});

    const [first, second] = sentRequests(fetchMock);
    const key = first.headers.get("Idempotency-Key");
    expect(key).toMatch(/^[0-9a-f-]{36}$/);
    expect(second.headers.get("Idempotency-Key")).toBe(key);
  });

  it("does not send a key unless asked", async () => {
    fetchMock.mockResolvedValue(ok({}));
    await baseQuery({ url: "/x", method: "POST", body: {} }, ctx(), {});
    expect(sentRequests(fetchMock)[0].headers.has("Idempotency-Key")).toBe(false);
  });
});
