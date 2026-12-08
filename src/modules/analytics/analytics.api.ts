import { api } from "@/core/api/api";
import type { Overview, OverviewArgs } from "./analytics.types";

export const analyticsApi = api.injectEndpoints({
  endpoints: (build) => ({
    /** The whole admin overview in one call: KPIs, both time series and all breakdowns. */
    getOverview: build.query<Overview, OverviewArgs>({
      query: (params) => ({ url: "/admin/analytics/overview", params: { ...params } }),
      providesTags: ["Analytics"],
    }),
  }),
});

export const { useGetOverviewQuery } = analyticsApi;
