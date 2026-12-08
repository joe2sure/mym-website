// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, screen } from "@testing-library/react";
import { renderWithStore } from "@/test/render";
import { ProtectedRoute } from "../components/protected-route";
import { sessionEnded } from "../auth.slice";
import type { PublicUser } from "../types";

const replace = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }), usePathname: () => "/admin/waitlist" }));

const user = (role: PublicUser["role"]): PublicUser => ({
  id: "u1", name: "Ada", email: "ada@example.com", role, tier: role === "admin" ? null : "free", country: null,
  status: "active", avatarUrl: null, avatarThumbUrl: null, lastLoginAt: null, createdAt: "2026-01-01T00:00:00.000Z",
});

beforeEach(() => replace.mockClear());
afterEach(cleanup);

const secret = <p>admin secret</p>;

describe("ProtectedRoute", () => {
  it("waits (without redirecting) while the session is being restored", () => {
    renderWithStore(<ProtectedRoute allow={["admin"]}>{secret}</ProtectedRoute>, { auth: { status: "hydrating", user: null } });
    expect(screen.getByText("Loading…")).toBeTruthy();
    expect(screen.queryByText("admin secret")).toBeNull();
    expect(replace).not.toHaveBeenCalled();
  });

  it("sends anonymous visitors to /login and remembers where they were going", () => {
    renderWithStore(<ProtectedRoute allow={["admin"]}>{secret}</ProtectedRoute>, { auth: { status: "anonymous", user: null } });
    expect(replace).toHaveBeenCalledWith("/login?next=%2Fadmin%2Fwaitlist");
    expect(screen.queryByText("admin secret")).toBeNull();
  });

  it("shows the page to a permitted role", () => {
    renderWithStore(<ProtectedRoute allow={["admin"]}>{secret}</ProtectedRoute>, { auth: { status: "authenticated", user: user("admin") } });
    expect(screen.getByText("admin secret")).toBeTruthy();
    expect(replace).not.toHaveBeenCalled();
  });

  it("sends a signed-in member away from admin pages to their own home, without rendering the page", () => {
    renderWithStore(<ProtectedRoute allow={["admin"]}>{secret}</ProtectedRoute>, { auth: { status: "authenticated", user: user("user") } });
    expect(replace).toHaveBeenCalledWith("/dashboard");
    expect(screen.queryByText("admin secret")).toBeNull();
  });

  it("after signing out, goes to a clean /login (no ?next)", () => {
    const { store } = renderWithStore(<ProtectedRoute allow={["admin"]}>{secret}</ProtectedRoute>, { auth: { status: "authenticated", user: user("admin") } });
    act(() => void store.dispatch(sessionEnded()));
    expect(replace).toHaveBeenLastCalledWith("/login");
  });
});
