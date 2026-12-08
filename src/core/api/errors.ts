import type { FetchBaseQueryError } from "@reduxjs/toolkit/query";
import type { ApiError, ApiFailure } from "./types";

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null;

export function isApiFailure(v: unknown): v is ApiFailure {
  return isRecord(v) && v.success === false && isRecord(v.error) && typeof v.error.code === "string" && typeof v.error.message === "string";
}

/** Type guard for errors surfaced by our base query. */
export function isApiError(v: unknown): v is ApiError {
  return isRecord(v) && typeof v.status === "number" && typeof v.code === "string" && typeof v.message === "string";
}

function parseRetryAfter(header: string | null | undefined): number | undefined {
  if (!header) return undefined;
  const seconds = Number(header);
  if (Number.isFinite(seconds) && seconds >= 0) return Math.ceil(seconds);
  const at = Date.parse(header);
  return Number.isNaN(at) ? undefined : Math.max(0, Math.ceil((at - Date.now()) / 1000));
}

/** Turns anything fetchBaseQuery can fail with into one stable, serialisable shape. */
export function toApiError(error: FetchBaseQueryError, response?: Response): ApiError {
  const retryAfterSeconds = parseRetryAfter(response?.headers.get("Retry-After"));

  if (typeof error.status === "number") {
    if (isApiFailure(error.data)) {
      const { code, message, details, requestId } = error.data.error;
      return { status: error.status, code, message, details, requestId, retryAfterSeconds };
    }
    return {
      status: error.status,
      code: error.status >= 500 ? "INTERNAL_ERROR" : "UNKNOWN",
      message: error.status >= 500 ? "Something went wrong on our side. Please try again." : "The request could not be completed.",
      retryAfterSeconds,
    };
  }

  switch (error.status) {
    case "FETCH_ERROR":
      return { status: 0, code: "NETWORK_ERROR", message: "Can't reach the server. Check your connection and try again." };
    case "TIMEOUT_ERROR":
      return { status: 0, code: "TIMEOUT", message: "The server took too long to respond. Please try again." };
    case "PARSING_ERROR":
      return { status: error.originalStatus, code: "BAD_RESPONSE", message: "The server sent an unexpected response." };
    default:
      return { status: 0, code: "UNKNOWN", message: "Something went wrong. Please try again." };
  }
}

/** Best human-readable message for any error a hook returns (ApiError, SerializedError, unknown). */
export function getErrorMessage(error: unknown, fallback = "Something went wrong. Please try again."): string {
  if (isApiError(error)) {
    if ((error.status === 429 || error.status === 503) && error.retryAfterSeconds) {
      return `${error.message} (try again in ${error.retryAfterSeconds}s)`;
    }
    return error.message;
  }
  if (isRecord(error) && typeof error.message === "string" && error.message) return error.message;
  return fallback;
}

/** Maps server validation details (`[{ path, message }]`) to `{ [field]: message }` for forms. */
export function getFieldErrors(error: unknown): Record<string, string> {
  if (!isApiError(error) || error.code !== "VALIDATION_ERROR" || !Array.isArray(error.details)) return {};
  const out: Record<string, string> = {};
  for (const d of error.details) {
    if (isRecord(d) && typeof d.path === "string" && typeof d.message === "string" && !(d.path in out)) out[d.path] = d.message;
  }
  return out;
}
