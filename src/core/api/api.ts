import { createApi } from "@reduxjs/toolkit/query/react";
import { baseQuery } from "./base-query";

/** Cache tags shared across modules. A mutation in one module invalidates reads in another through these. */
export const TAG_TYPES = ["Session", "Waitlist", "Investor", "Visit", "Activity", "Analytics", "Public", "Content", "Pricing"] as const;
export type TagType = (typeof TAG_TYPES)[number];

/**
 * The single RTK Query API instance. It declares NO endpoints itself:
 * every module adds its own with `api.injectEndpoints(...)` in `modules/<name>/<name>.api.ts`.
 */
export const api = createApi({
  reducerPath: "api",
  baseQuery,
  tagTypes: TAG_TYPES,
  keepUnusedDataFor: 60,
  refetchOnReconnect: true,
  endpoints: () => ({}),
});
