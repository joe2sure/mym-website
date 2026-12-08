import { api } from "@/core/api/api";
import type { ApiMeta } from "@/core/api/base-query";
import type { Paginated } from "@/core/api/types";
import type {
  JoinWaitlistRequest,
  JoinWaitlistResult,
  WaitlistEntry,
  WaitlistFilters,
  WaitlistListArgs,
  WaitlistPatch,
} from "./waitlist.types";

const LIST = { type: "Waitlist" as const, id: "LIST" };
const FACETS = { type: "Waitlist" as const, id: "FACETS" };

export const waitlistApi = api.injectEndpoints({
  endpoints: (build) => ({
    /** Public landing-page signup. Always answers the same way whether or not the email already exists. */
    joinWaitlist: build.mutation<JoinWaitlistResult, JoinWaitlistRequest>({
      query: (body) => ({ url: "/waitlist", method: "POST", body, skipAuth: true }),
    }),

    /* ------------------------------ admin ------------------------------ */
    getWaitlist: build.query<Paginated<WaitlistEntry>, WaitlistListArgs>({
      query: (args) => ({ url: "/admin/waitlist", params: { ...args } }),
      transformResponse: (items: WaitlistEntry[], meta: ApiMeta | undefined, args) => ({
        items,
        page: meta?.page ?? { page: args.page, limit: args.limit, total: items.length, totalPages: 1 },
      }),
      providesTags: (res) => [LIST, ...(res?.items ?? []).map((e) => ({ type: "Waitlist" as const, id: e.id }))],
    }),

    /** Distinct countries present in the list (for the filter dropdown). */
    getWaitlistFacets: build.query<{ countries: string[] }, void>({
      query: () => ({ url: "/admin/waitlist/facets" }),
      providesTags: [FACETS],
    }),

    updateWaitlistEntry: build.mutation<WaitlistEntry, { id: string; patch: WaitlistPatch }>({
      query: ({ id, patch }) => ({ url: `/admin/waitlist/${id}`, method: "PATCH", body: patch }),
      onQueryStarted: (arg, lifecycle) => applyOptimisticPatch(arg, lifecycle),
      invalidatesTags: (_res, _err, { id }) => [{ type: "Waitlist", id }, FACETS, "Activity", "Analytics"],
    }),

    removeWaitlistEntry: build.mutation<{ removed: boolean }, { id: string }>({
      query: ({ id }) => ({ url: `/admin/waitlist/${id}`, method: "DELETE" }),
      invalidatesTags: [LIST, FACETS, "Activity", "Analytics"],
    }),

    /** CSV text for the given filters (server-side, up to 20k rows). Not cached: it is an action, not data. */
    exportWaitlistCsv: build.mutation<string, WaitlistFilters>({
      query: (filters) => ({ url: "/admin/waitlist/export.csv", params: { ...filters }, responseType: "text" }),
    }),
  }),
});

/**
 * Makes a status/tier/country change appear instantly in every cached list page that contains the row,
 * and puts it back if the server refuses. (Tag invalidation then refetches the authoritative data either way.)
 */
async function applyOptimisticPatch(
  { id, patch }: { id: string; patch: WaitlistPatch },
  { dispatch, getState, queryFulfilled }: { dispatch: (action: never) => unknown; getState: () => unknown; queryFulfilled: Promise<unknown> },
): Promise<void> {
  const undo: Array<() => void> = [];
  const cached = waitlistApi.util.selectInvalidatedBy(getState() as Parameters<typeof waitlistApi.util.selectInvalidatedBy>[0], [{ type: "Waitlist", id }]);
  for (const entry of cached) {
    if (entry.endpointName !== "getWaitlist") continue;
    const result = dispatch(
      waitlistApi.util.updateQueryData("getWaitlist", entry.originalArgs as WaitlistListArgs, (draft) => {
        const row = draft.items.find((e) => e.id === id);
        if (row) Object.assign(row, patch);
      }) as never,
    ) as { undo: () => void };
    undo.push(result.undo);
  }
  try {
    await queryFulfilled;
  } catch {
    undo.forEach((fn) => fn());
  }
}

export const {
  useJoinWaitlistMutation,
  useGetWaitlistQuery,
  useGetWaitlistFacetsQuery,
  useUpdateWaitlistEntryMutation,
  useRemoveWaitlistEntryMutation,
  useExportWaitlistCsvMutation,
} = waitlistApi;
