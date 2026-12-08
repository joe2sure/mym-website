import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fakeLocalStorage } from "./helpers";
import { clearAccessToken, clearTokens, getAccessToken, getRefreshToken, REFRESH_TOKEN_KEY, setTokens } from "../token-storage";

beforeEach(() => {
  vi.stubGlobal("localStorage", fakeLocalStorage());
  clearTokens();
});
afterEach(() => vi.unstubAllGlobals());

describe("token storage", () => {
  it("keeps the access token in memory only and the refresh token in localStorage", () => {
    setTokens({ accessToken: "a1", refreshToken: "r1" });
    expect(getAccessToken()).toBe("a1");
    expect(getRefreshToken()).toBe("r1");
    expect(localStorage.getItem(REFRESH_TOKEN_KEY)).toBe("r1");
    expect(JSON.stringify([...Array(localStorage.length).keys()].map((i) => localStorage.getItem(localStorage.key(i)!)))).not.toContain("a1");
  });

  it("clearTokens wipes both; clearAccessToken keeps the refresh token", () => {
    setTokens({ accessToken: "a1", refreshToken: "r1" });
    clearAccessToken();
    expect(getAccessToken()).toBeNull();
    expect(getRefreshToken()).toBe("r1");
    clearTokens();
    expect(getRefreshToken()).toBeNull();
  });

  it("survives blocked storage", () => {
    vi.stubGlobal("localStorage", {
      getItem: () => { throw new Error("denied"); },
      setItem: () => { throw new Error("denied"); },
      removeItem: () => { throw new Error("denied"); },
    });
    expect(() => setTokens({ accessToken: "a", refreshToken: "r" })).not.toThrow();
    expect(getAccessToken()).toBe("a");
    expect(getRefreshToken()).toBeNull();
  });
});
