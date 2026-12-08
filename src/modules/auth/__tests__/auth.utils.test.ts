import { describe, expect, it } from "vitest";
import { homeFor, safeNextPath } from "../auth.utils";

describe("safeNextPath", () => {
  it("accepts same-site relative paths", () => {
    expect(safeNextPath("/admin/waitlist?page=2")).toBe("/admin/waitlist?page=2");
  });
  it.each([null, undefined, "", "admin", "//evil.com", "https://evil.com", "/\\evil.com"])("rejects %s", (v) => {
    expect(safeNextPath(v as string | null | undefined)).toBeNull();
  });
});

describe("homeFor", () => {
  it("routes by role", () => {
    expect(homeFor("admin")).toBe("/admin");
    expect(homeFor("user")).toBe("/dashboard");
  });
});
