import { describe, expect, it } from "vitest";
import { authSlice, selectAuthStatus, selectCurrentUser, selectIsAdmin, sessionEnded, sessionStarted } from "../auth.slice";
import type { PublicUser } from "../types";

const user = (role: PublicUser["role"]): PublicUser => ({
  id: "u1", name: "Ada", email: "ada@example.com", role, tier: role === "admin" ? null : "free", country: null,
  status: "active", avatarUrl: null, avatarThumbUrl: null, lastLoginAt: null, createdAt: "2026-01-01T00:00:00.000Z",
});

describe("authSlice", () => {
  it("starts in `hydrating` so server and first client render agree", () => {
    const s = authSlice.reducer(undefined, { type: "@@init" });
    expect(s).toEqual({ status: "hydrating", user: null });
  });

  it("starts and ends a session", () => {
    const started = authSlice.reducer(undefined, sessionStarted(user("admin")));
    expect(started.status).toBe("authenticated");
    const ended = authSlice.reducer(started, sessionEnded());
    expect(ended).toEqual({ status: "anonymous", user: null });
  });

  it("selectors read from the slice state", () => {
    const state = { auth: authSlice.reducer(undefined, sessionStarted(user("admin"))) };
    expect(selectAuthStatus(state)).toBe("authenticated");
    expect(selectCurrentUser(state)?.email).toBe("ada@example.com");
    expect(selectIsAdmin(state)).toBe(true);
    expect(selectIsAdmin({ auth: authSlice.reducer(undefined, sessionStarted(user("user"))) })).toBe(false);
  });
});
