import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { makeStore } from "@/store/store";
import { getAuthBridge } from "@/core/api/auth-bridge";
import { authApi } from "../auth.api";
import { startAuth, endSession } from "../auth.bootstrap";
import { selectAuthStatus, selectCurrentUser } from "../auth.slice";
import { clearTokens, getAccessToken, getRefreshToken } from "../token-storage";
import type { AuthResult } from "../types";
import { fakeLocalStorage } from "./helpers";

const result = (n: number): AuthResult => ({
  user: { id: "u1", name: "Ada Admin", email: "ada@example.com", role: "admin", tier: null, country: null, status: "active", avatarUrl: null, avatarThumbUrl: null, lastLoginAt: null, createdAt: "2026-01-01T00:00:00.000Z" },
  accessToken: `access-${n}`, accessTokenExpiresAt: "2026-12-05T10:15:00.000Z",
  refreshToken: `refresh-${n}`, refreshTokenExpiresAt: "2027-01-04T10:00:00.000Z",
});

const ok = (data: unknown) => new Response(JSON.stringify({ success: true, data }), { status: 200, headers: { "content-type": "application/json" } });
const fail = (status: number, code: string, message: string) =>
  new Response(JSON.stringify({ success: false, error: { code, message } }), { status, headers: { "content-type": "application/json" } });

let fetchMock: ReturnType<typeof vi.fn>;
let stop: (() => void) | undefined;

const path = (call: unknown[]) => new URL((call[0] as Request).url).pathname;
const paths = () => fetchMock.mock.calls.map(path);
const bodyOf = async (i: number) => (fetchMock.mock.calls[i][0] as Request).clone().json();

beforeEach(() => {
  vi.stubGlobal("localStorage", fakeLocalStorage());
  clearTokens();
  fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  stop?.();
  stop = undefined;
  vi.unstubAllGlobals();
});

const settled = (store: ReturnType<typeof makeStore>) => vi.waitFor(() => expect(selectAuthStatus(store.getState())).not.toBe("hydrating"));

describe("session restore on start-up", () => {
  it("is anonymous without calling the API when no refresh token is stored", async () => {
    const store = makeStore();
    stop = startAuth(store);
    await settled(store);
    expect(selectAuthStatus(store.getState())).toBe("anonymous");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("restores the session and rotates the stored token", async () => {
    // A fresh page load: only the refresh token survives (the access token lived in memory).
    localStorage.setItem("mym_refresh_v1", "refresh-1");
    fetchMock.mockImplementation(async () => ok(result(2)));

    const store = makeStore();
    stop = startAuth(store);
    await settled(store);

    expect(selectAuthStatus(store.getState())).toBe("authenticated");
    expect(selectCurrentUser(store.getState())?.email).toBe("ada@example.com");
    expect(paths()).toEqual(["/api/v1/auth/refresh"]);
    expect(await bodyOf(0)).toEqual({ refreshToken: "refresh-1" });
    expect(getRefreshToken()).toBe("refresh-2");
    expect(getAccessToken()).toBe("access-2");
  });

  it("ends the session and wipes tokens when the server rejects the refresh token", async () => {
    localStorage.setItem("mym_refresh_v1", "refresh-dead");
    fetchMock.mockImplementation(async () => fail(401, "UNAUTHORIZED", "Session expired"));

    const store = makeStore();
    stop = startAuth(store);
    await settled(store);

    expect(selectAuthStatus(store.getState())).toBe("anonymous");
    expect(getRefreshToken()).toBeNull();
  });

  it("keeps the refresh token when the server is merely unreachable", async () => {
    localStorage.setItem("mym_refresh_v1", "refresh-1");
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));

    const store = makeStore();
    stop = startAuth(store);
    await settled(store);

    expect(selectAuthStatus(store.getState())).toBe("anonymous");
    expect(getRefreshToken()).toBe("refresh-1");
  });

  it("shares one refresh between concurrent callers (tokens are single-use)", async () => {
    localStorage.setItem("mym_refresh_v1", "refresh-1");
    fetchMock.mockImplementation(async () => ok(result(2)));

    const store = makeStore();
    stop = startAuth(store);
    const bridge = getAuthBridge()!;
    const [a, b] = await Promise.all([bridge.refresh(), bridge.refresh()]);

    expect([a, b]).toEqual([true, true]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("retries with the newer token when another tab rotated it first", async () => {
    localStorage.setItem("mym_refresh_v1", "refresh-1");
    fetchMock
      .mockImplementationOnce(async () => {
        localStorage.setItem("mym_refresh_v1", "refresh-from-other-tab");
        return fail(401, "UNAUTHORIZED", "Token already used");
      })
      .mockImplementationOnce(async () => ok(result(3)));

    const store = makeStore();
    stop = startAuth(store);
    await settled(store);

    expect(selectAuthStatus(store.getState())).toBe("authenticated");
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(await bodyOf(1)).toEqual({ refreshToken: "refresh-from-other-tab" });
  });
});

describe("login", () => {
  it("stores the session on success", async () => {
    fetchMock.mockImplementation(async () => ok(result(1)));
    const store = makeStore();
    stop = startAuth(store);
    await settled(store);

    await store.dispatch(authApi.endpoints.login.initiate({ email: "ada@example.com", password: "pw", role: "admin" })).unwrap();
    await vi.waitFor(() => expect(selectAuthStatus(store.getState())).toBe("authenticated"));

    expect(getAccessToken()).toBe("access-1");
    expect(getRefreshToken()).toBe("refresh-1");
    expect(await bodyOf(0)).toEqual({ email: "ada@example.com", password: "pw", role: "admin" });
  });

  it("surfaces the server message on wrong credentials and never tries to refresh", async () => {
    fetchMock.mockImplementation(async () => fail(401, "UNAUTHORIZED", "Incorrect email or password."));
    const store = makeStore();
    stop = startAuth(store);
    await settled(store);

    await expect(store.dispatch(authApi.endpoints.login.initiate({ email: "x@y.co", password: "bad" })).unwrap()).rejects.toMatchObject({
      status: 401, message: "Incorrect email or password.",
    });
    expect(selectAuthStatus(store.getState())).toBe("anonymous");
    expect(getAccessToken()).toBeNull();
    expect(paths()).toEqual(["/api/v1/auth/login"]);
  });
});

describe("authenticated requests", () => {
  it("refreshes an expired access token transparently and replays the request", async () => {
    const store = makeStore();
    stop = startAuth(store);
    await settled(store);

    fetchMock
      .mockImplementationOnce(async () => ok(result(1))) // login
      .mockImplementationOnce(async () => fail(401, "UNAUTHORIZED", "Token expired")) // /me with expired token
      .mockImplementationOnce(async () => ok(result(2))) // refresh
      .mockImplementationOnce(async () => ok(result(2).user)); // /me replay

    await store.dispatch(authApi.endpoints.login.initiate({ email: "ada@example.com", password: "pw" })).unwrap();
    const me = await store.dispatch(authApi.endpoints.me.initiate()).unwrap();

    expect(me.email).toBe("ada@example.com");
    expect(paths()).toEqual(["/api/v1/auth/login", "/api/v1/auth/me", "/api/v1/auth/refresh", "/api/v1/auth/me"]);
    expect((fetchMock.mock.calls[1][0] as Request).headers.get("Authorization")).toBe("Bearer access-1");
    expect((fetchMock.mock.calls[3][0] as Request).headers.get("Authorization")).toBe("Bearer access-2");
  });
});

describe("endSession", () => {
  it("clears tokens, the user and every cached response", async () => {
    const store = makeStore();
    stop = startAuth(store);
    await settled(store);
    fetchMock.mockImplementation(async () => ok(result(1)));
    await store.dispatch(authApi.endpoints.login.initiate({ email: "ada@example.com", password: "pw" })).unwrap();
    await vi.waitFor(() => expect(getRefreshToken()).toBe("refresh-1"));

    endSession(store);

    expect(selectAuthStatus(store.getState())).toBe("anonymous");
    expect(selectCurrentUser(store.getState())).toBeNull();
    expect(getRefreshToken()).toBeNull();
    expect(getAccessToken()).toBeNull();
    expect(Object.keys(store.getState().api.mutations)).toHaveLength(0);
  });
});
