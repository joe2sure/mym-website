import { api } from "@/core/api/api";
import type { ApiMeta } from "@/core/api/base-query";
import type { Paginated } from "@/core/api/types";
import type { ActivityEvent, ActivityFilters, ActivityListArgs } from "./activity.types";

export const activityApi = api.injectEndpoints({
  endpoints: (build) => ({
    getActivity: build.query<Paginated<ActivityEvent>, ActivityListArgs>({
      query: (args) => ({ url: "/admin/activity", params: { ...args } }),
      transformResponse: (items: ActivityEvent[], meta: ApiMeta | undefined, args) => ({
        items,
        page: meta?.page ?? { page: args.page, limit: args.limit, total: items.length, totalPages: 1 },
      }),
      // Any waitlist/investor change invalidates "Activity", so the feed refreshes the next time it is on screen.
      providesTags: ["Activity"],
    }),

    /** CSV text for the given filters (server-side, up to 20k rows). An action, so not cached. */
    exportActivityCsv: build.mutation<string, ActivityFilters>({
      query: (filters) => ({ url: "/admin/activity/export.csv", params: { ...filters }, responseType: "text" }),
    }),
  }),
});

export const { useGetActivityQuery, useExportActivityCsvMutation } = activityApi;
