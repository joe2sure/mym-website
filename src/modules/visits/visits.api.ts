import { api } from "@/core/api/api";
import type { TrackVisitBatchResult, TrackVisitResult, VisitPayload } from "./visits.types";

export const visitsApi = api.injectEndpoints({
  endpoints: (build) => ({
    /** Fire-and-forget beacon. The server answers 202 identically whether the view was stored, de-duplicated or ignored. */
    trackVisit: build.mutation<TrackVisitResult, VisitPayload>({
      query: (body) => ({ url: "/visits", method: "POST", body, skipAuth: true }),
    }),
    /** Up to 50 queued views at once (used to catch up after being offline). */
    trackVisitBatch: build.mutation<TrackVisitBatchResult, { visits: VisitPayload[] }>({
      query: (body) => ({ url: "/visits/batch", method: "POST", body, skipAuth: true }),
    }),
  }),
});

export const { useTrackVisitMutation, useTrackVisitBatchMutation } = visitsApi;
