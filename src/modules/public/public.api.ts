import { api } from "@/core/api/api";
import type { Bootstrap } from "./public.types";

export const publicApi = api.injectEndpoints({
  endpoints: (build) => ({
    getBootstrap: build.query<Bootstrap, { tz?: string }>({
      query: ({ tz }) => ({ url: "/public/bootstrap", params: { tz }, skipAuth: true }),
      providesTags: ["Public"],
      keepUnusedDataFor: 300,
    }),
  }),
});

export const { useGetBootstrapQuery } = publicApi;
