import { describe, expect, it } from "vitest";
import { getErrorMessage, getFieldErrors, isApiError, toApiError } from "../errors";

describe("toApiError", () => {
  it("reads the server failure envelope", () => {
    const err = toApiError({
      status: 422,
      data: { success: false, error: { code: "VALIDATION_ERROR", message: "Validation failed", details: [{ path: "email", message: "Invalid email" }], requestId: "req-1" } },
    });
    expect(err).toMatchObject({ status: 422, code: "VALIDATION_ERROR", requestId: "req-1" });
  });

  it("falls back to a safe message for non-envelope 5xx bodies", () => {
    const err = toApiError({ status: 502, data: "<html>Bad gateway</html>" });
    expect(err.code).toBe("INTERNAL_ERROR");
    expect(err.message).not.toContain("html");
  });

  it("maps transport failures", () => {
    expect(toApiError({ status: "FETCH_ERROR", error: "x" })).toMatchObject({ status: 0, code: "NETWORK_ERROR" });
    expect(toApiError({ status: "TIMEOUT_ERROR", error: "x" })).toMatchObject({ code: "TIMEOUT" });
    expect(toApiError({ status: "PARSING_ERROR", originalStatus: 200, data: "", error: "x" })).toMatchObject({ status: 200, code: "BAD_RESPONSE" });
  });

  it("parses Retry-After seconds from the response", () => {
    const res = new Response(null, { status: 429, headers: { "Retry-After": "12" } });
    const err = toApiError({ status: 429, data: { success: false, error: { code: "TOO_MANY_REQUESTS", message: "Slow down" } } }, res);
    expect(err.retryAfterSeconds).toBe(12);
  });
});

describe("getErrorMessage", () => {
  it("prefers ApiError messages and adds the retry hint", () => {
    expect(getErrorMessage({ status: 429, code: "TOO_MANY_REQUESTS", message: "Slow down", retryAfterSeconds: 30 })).toBe("Slow down (try again in 30s)");
  });
  it("handles SerializedError-like and unknown values", () => {
    expect(getErrorMessage({ message: "Oops" })).toBe("Oops");
    expect(getErrorMessage(undefined, "Fallback")).toBe("Fallback");
  });
});

describe("getFieldErrors", () => {
  it("maps validation details to a field → message record (first message wins)", () => {
    const e = { status: 422, code: "VALIDATION_ERROR", message: "Validation failed", details: [{ path: "email", message: "Invalid email" }, { path: "email", message: "Too long" }, { path: "country", message: "Required" }] };
    expect(getFieldErrors(e)).toEqual({ email: "Invalid email", country: "Required" });
  });
  it("returns {} for other errors", () => {
    expect(getFieldErrors({ status: 401, code: "UNAUTHORIZED", message: "No" })).toEqual({});
    expect(isApiError({ status: 401, code: "UNAUTHORIZED", message: "No" })).toBe(true);
    expect(isApiError("nope")).toBe(false);
  });
});
