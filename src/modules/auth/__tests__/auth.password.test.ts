import { describe, expect, it } from "vitest";
import { isLoginNotice, normalizeResetCode, validateNewPassword } from "../auth.password";
import { setSignOutNotice, takeSignOutNotice } from "../sign-out-notice";

describe("validateNewPassword (mirrors the server policy)", () => {
  it.each([
    ["short1", "Password must be at least 8 characters"],
    ["12345678", "Password must contain a letter"],
    ["abcdefgh", "Password must contain a number"],
    ["a1".repeat(37), "Password must be at most 72 characters"],
  ])("rejects %s", (pw, message) => expect(validateNewPassword(pw)).toBe(message));

  it("accepts a valid password at the boundaries", () => {
    expect(validateNewPassword("abcdefg1")).toBeNull();
    expect(validateNewPassword(`a1${"x".repeat(70)}`)).toBeNull(); // 72 chars
  });
});

describe("normalizeResetCode", () => {
  it("keeps only the first six digits", () => {
    expect(normalizeResetCode("48a2-590 77")).toBe("482590");
    expect(normalizeResetCode("")).toBe("");
  });
});

describe("login notices", () => {
  it("only accepts known notice keys from the URL", () => {
    expect(isLoginNotice("password-updated")).toBe(true);
    expect(isLoginNotice("<script>")).toBe(false);
    expect(isLoginNotice(null)).toBe(false);
  });

  it("hands a sign-out notice over exactly once", () => {
    setSignOutNotice("password-changed");
    expect(takeSignOutNotice()).toBe("password-changed");
    expect(takeSignOutNotice()).toBeNull();
  });
});
