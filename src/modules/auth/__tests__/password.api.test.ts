import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { makeStore } from "@/store/store";
import { registerAuthBridge } from "@/core/api/auth-bridge";
import { authApi } from "../auth.api";

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
const ok = (data: unknown, status = 200) => json(status, { success: true, data });

let fetchMock: ReturnType<typeof vi.fn>;
const req = () => fetchMock.mock.calls[0][0] as Request;

beforeEach(() => {
  fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
  registerAuthBridge({ getAccessToken: () => "member-token", refresh: async () => false, onAuthFailure: () => {} });
});
afterEach(() => {
  registerAuthBridge(null);
  vi.unstubAllGlobals();
});

describe("password recovery endpoints", () => {
  it("forgot-password is public and returns the server's enumeration-safe message", async () => {
    fetchMock.mockResolvedValue(ok({ requested: true, message: "If that email has an account, a code is on its way." }, 202));
    const res = await makeStore().dispatch(authApi.endpoints.forgotPassword.initiate({ email: "ada@example.com" })).unwrap();

    expect(res.message).toMatch(/code is on its way/);
    expect(new URL(req().url).pathname).toBe("/api/v1/auth/forgot-password");
    expect(req().headers.get("Authorization")).toBeNull();
    expect(await req().json()).toEqual({ email: "ada@example.com" });
  });

  it("reset-password is public, sends email + code + new password, and surfaces an invalid code", async () => {
    fetchMock.mockResolvedValue(json(400, { success: false, error: { code: "BAD_REQUEST", message: "Invalid or expired code" } }));
    await expect(
      makeStore().dispatch(authApi.endpoints.resetPassword.initiate({ email: "ada@example.com", code: "123456", newPassword: "Sup3rSecret!" })).unwrap(),
    ).rejects.toMatchObject({ status: 400, message: "Invalid or expired code" });
    expect(req().headers.get("Authorization")).toBeNull();
    expect(await req().json()).toEqual({ email: "ada@example.com", code: "123456", newPassword: "Sup3rSecret!" });
  });

  it("reset-password never tries a token refresh on failure (it has no session)", async () => {
    const refresh = vi.fn(async () => true);
    registerAuthBridge({ getAccessToken: () => null, refresh, onAuthFailure: () => {} });
    fetchMock.mockResolvedValue(json(401, { success: false, error: { code: "UNAUTHORIZED", message: "nope" } }));
    await makeStore().dispatch(authApi.endpoints.resetPassword.initiate({ email: "a@b.co", code: "123456", newPassword: "Sup3rSecret!" }));
    expect(refresh).not.toHaveBeenCalled();
  });
});

describe("account security endpoints", () => {
  it("change-password sends the bearer token and both passwords", async () => {
    fetchMock.mockResolvedValue(ok({ passwordChanged: true, reauthenticate: true }));
    await makeStore().dispatch(authApi.endpoints.changePassword.initiate({ currentPassword: "Old-pass1", newPassword: "New-pass2" })).unwrap();

    expect(new URL(req().url).pathname).toBe("/api/v1/auth/change-password");
    expect(req().headers.get("Authorization")).toBe("Bearer member-token");
    expect(await req().json()).toEqual({ currentPassword: "Old-pass1", newPassword: "New-pass2" });
  });

  it("change-password reports a wrong current password", async () => {
    fetchMock.mockResolvedValue(json(400, { success: false, error: { code: "BAD_REQUEST", message: "Current password is incorrect" } }));
    await expect(
      makeStore().dispatch(authApi.endpoints.changePassword.initiate({ currentPassword: "nope", newPassword: "New-pass2" })).unwrap(),
    ).rejects.toMatchObject({ status: 400, message: "Current password is incorrect" });
  });

  it("logout-all is authenticated", async () => {
    fetchMock.mockResolvedValue(ok({ loggedOut: true }));
    await makeStore().dispatch(authApi.endpoints.logoutAll.initiate()).unwrap();
    expect(new URL(req().url).pathname).toBe("/api/v1/auth/logout-all");
    expect(req().headers.get("Authorization")).toBe("Bearer member-token");
  });
});
