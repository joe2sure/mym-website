// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { errorEnvelope, okEnvelope, renderWithStore } from "@/test/render";
import { AccountSecurity } from "../components/account-security";
import { ProtectedRoute } from "../components/protected-route";
import { selectAuthStatus } from "../auth.slice";
import { clearTokens, getRefreshToken, setTokens } from "../token-storage";
import type { PublicUser } from "../types";
import { fakeLocalStorage } from "./helpers";

const replace = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }), usePathname: () => "/dashboard" }));

const member: PublicUser = {
  id: "u1", name: "Ada", email: "ada@example.com", role: "user", tier: "free", country: null, status: "active",
  avatarUrl: null, avatarThumbUrl: null, lastLoginAt: null, createdAt: "2026-01-01T00:00:00.000Z",
};
const signedIn = { auth: { status: "authenticated" as const, user: member } };

let fetchMock: ReturnType<typeof vi.fn>;
const paths = () => fetchMock.mock.calls.map((c) => new URL((c[0] as Request).url).pathname);

beforeEach(() => {
  vi.stubGlobal("localStorage", fakeLocalStorage());
  setTokens({ accessToken: "a", refreshToken: "r-123456789012345678901" });
  replace.mockClear();
  fetchMock = vi.fn(async () => okEnvelope({ passwordChanged: true, reauthenticate: true }));
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  cleanup();
  clearTokens();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

async function fillChange(user: ReturnType<typeof userEvent.setup>, current = "Old-pass1", next = "New-pass2", confirm = next) {
  await user.type(screen.getByLabelText("Current password"), current);
  await user.type(screen.getByLabelText("New password"), next);
  await user.type(screen.getByLabelText("Confirm new password"), confirm);
  await user.click(screen.getByRole("button", { name: "Change password" }));
}

describe("AccountSecurity", () => {
  it("changes the password, signs out locally, and the guard sends the person to /login with a notice", async () => {
    const { store } = renderWithStore(
      <ProtectedRoute allow={["user"]}>
        <AccountSecurity />
      </ProtectedRoute>,
      signedIn,
    );
    await fillChange(userEvent.setup());

    await waitFor(() => expect(replace).toHaveBeenLastCalledWith("/login?notice=password-changed"));
    expect(selectAuthStatus(store.getState())).toBe("anonymous");
    expect(getRefreshToken()).toBeNull();
    expect(paths()[0]).toBe("/api/v1/auth/change-password");
  });

  it("keeps the person signed in and explains when the current password is wrong", async () => {
    fetchMock.mockResolvedValue(errorEnvelope(400, "BAD_REQUEST", "Current password is incorrect"));
    const { store } = renderWithStore(<AccountSecurity />, signedIn);
    await fillChange(userEvent.setup(), "wrong-one1");

    expect((await screen.findByRole("alert")).textContent).toBe("Current password is incorrect");
    expect(selectAuthStatus(store.getState())).toBe("authenticated");
    expect(getRefreshToken()).not.toBeNull();
  });

  it("validates locally before calling the API", async () => {
    renderWithStore(<AccountSecurity />, signedIn);
    const user = userEvent.setup();
    await fillChange(user, "Old-pass1", "weak");
    expect(await screen.findByText(/at least 8 characters/i)).toBeTruthy();

    await user.clear(screen.getByLabelText("New password"));
    await user.type(screen.getByLabelText("New password"), "Old-pass1");
    await user.click(screen.getByRole("button", { name: "Change password" }));
    expect(await screen.findByText(/must differ from the current one/i)).toBeTruthy();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("signs out of all devices only after the server confirms, then shows the right notice", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    fetchMock.mockResolvedValue(okEnvelope({ loggedOut: true }));
    const { store } = renderWithStore(
      <ProtectedRoute allow={["user"]}>
        <AccountSecurity />
      </ProtectedRoute>,
      signedIn,
    );
    await userEvent.setup().click(screen.getByRole("button", { name: "Sign out of all devices" }));

    await waitFor(() => expect(replace).toHaveBeenLastCalledWith("/login?notice=signed-out-everywhere"));
    expect(paths()[0]).toBe("/api/v1/auth/logout-all");
    expect(selectAuthStatus(store.getState())).toBe("anonymous");
  });

  it("stays signed in when the server can't be reached for sign-out-everywhere", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
    const { store } = renderWithStore(<AccountSecurity />, signedIn);
    await userEvent.setup().click(screen.getByRole("button", { name: "Sign out of all devices" }));

    expect((await screen.findByRole("alert")).textContent).toMatch(/couldn.t sign out of your other devices/i);
    expect(selectAuthStatus(store.getState())).toBe("authenticated");
  });
});
