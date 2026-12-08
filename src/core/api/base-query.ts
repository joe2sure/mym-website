import { fetchBaseQuery } from "@reduxjs/toolkit/query";
import type { BaseQueryFn, FetchArgs, FetchBaseQueryMeta } from "@reduxjs/toolkit/query";
import { env } from "@/core/config/env";
import { getAuthBridge } from "./auth-bridge";
import { toApiError } from "./errors";
import type { ApiError, ApiSuccess, PageMeta } from "./types";

type Primitive = string | number | boolean | null | undefined;

/** Everything an endpoint can ask of the HTTP layer. */
export type ApiRequest = {
  url: string;
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  params?: Record<string, Primitive>;
  headers?: Record<string, string>;
  /** Public endpoint or credential exchange: no Authorization header, and a 401 is NOT retried via refresh. */
  skipAuth?: boolean;
  /** Send an `Idempotency-Key` so a retried write applies exactly once. The key is reused if the request is replayed after a token refresh. */
  idempotent?: boolean;
  /** `text` for CSV exports; the envelope is not unwrapped for text. */
  responseType?: "json" | "text";
};

export type ApiMeta = FetchBaseQueryMeta & { page?: PageMeta };

const rawBaseQuery = fetchBaseQuery({ baseUrl: env.apiBaseUrl });

function newIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
}

function cleanParams(params: ApiRequest["params"]): Record<string, string | number | boolean> | undefined {
  if (!params) return undefined;
  const out: Record<string, string | number | boolean> = {};
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== "") out[k] = v;
  return out;
}

function toFetchArgs(req: ApiRequest, token: string | null, idempotencyKey?: string): FetchArgs {
  const headers: Record<string, string> = { ...req.headers };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (idempotencyKey) headers["Idempotency-Key"] = idempotencyKey;
  return {
    url: req.url,
    method: req.method ?? "GET",
    body: req.body,
    params: cleanParams(req.params),
    headers,
    responseHandler: req.responseType === "text" ? "text" : "content-type",
  };
}

const isEnvelope = (v: unknown): v is ApiSuccess<unknown> =>
  typeof v === "object" && v !== null && (v as { success?: unknown }).success === true && "data" in v;

/**
 * The one HTTP entry point for every module.
 *  - attaches the bearer token (via the registered AuthBridge)
 *  - on 401: refreshes once (single-flight) and replays the request; otherwise signals auth failure
 *  - unwraps `{ success, data, meta }` so endpoints deal only with `data` (pagination goes to `meta.page`)
 *  - normalises every failure into an `ApiError`
 */
export const baseQuery: BaseQueryFn<ApiRequest, unknown, ApiError, object, ApiMeta> = async (request, api, extraOptions) => {
  const bridge = request.skipAuth ? null : getAuthBridge();
  const idempotencyKey = request.idempotent ? newIdempotencyKey() : undefined;
  const run = () => rawBaseQuery(toFetchArgs(request, bridge?.getAccessToken() ?? null, idempotencyKey), api, extraOptions);

  let result = await run();

  if (result.error?.status === 401 && bridge) {
    const refreshed = await bridge.refresh();
    if (refreshed) result = await run();
    // No way to refresh, or the fresh token was rejected too: the session is over.
    if (!refreshed || result.error?.status === 401) bridge.onAuthFailure();
  }

  if (result.error) return { error: toApiError(result.error, result.meta?.response) };

  const body = result.data;
  if (isEnvelope(body)) {
    const page = body.meta && "totalPages" in body.meta ? (body.meta as unknown as PageMeta) : undefined;
    return { data: body.data, meta: { ...result.meta, page } as ApiMeta };
  }
  return { data: body, meta: result.meta as ApiMeta };
};
