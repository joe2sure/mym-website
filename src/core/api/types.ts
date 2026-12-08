/** Wire contract of the MYM API (see server `core/http/response.ts` and `core/errors`). */

export type PageMeta = { page: number; limit: number; total: number; totalPages: number };

export type ApiSuccess<T> = { success: true; data: T; meta?: Record<string, unknown> };

export type ServerErrorCode =
  | "BAD_REQUEST"
  | "VALIDATION_ERROR"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "IDEMPOTENCY_KEY_REUSED"
  | "IDEMPOTENCY_IN_PROGRESS"
  | "ACCOUNT_LOCKED"
  | "TOO_MANY_REQUESTS"
  | "SERVICE_UNAVAILABLE"
  | "INTERNAL_ERROR";

/** Codes produced on the client when no (valid) server envelope exists. */
export type ClientErrorCode = "NETWORK_ERROR" | "TIMEOUT" | "BAD_RESPONSE" | "UNKNOWN";

export type ApiFailure = {
  success: false;
  error: { code: ServerErrorCode; message: string; details?: unknown; requestId?: string };
};

/** What every failed RTK Query call exposes to the UI. Plain data → safe in the Redux store. */
export type ApiError = {
  /** HTTP status, or 0 when the request never produced a response. */
  status: number;
  code: ServerErrorCode | ClientErrorCode;
  message: string;
  details?: unknown;
  requestId?: string;
  /** Seconds, from the `Retry-After` header on 429/503 responses. */
  retryAfterSeconds?: number;
};

export type Paginated<T> = { items: T[]; page: PageMeta };
