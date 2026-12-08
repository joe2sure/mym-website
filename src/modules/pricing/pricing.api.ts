import { api } from "@/core/api/api";
import type { PricingResult, RegionCode } from "./pricing.types";

export const pricingApi = api.injectEndpoints({
  endpoints: (build) => ({
    /** Plans for one region — used when a visitor previews a region other than the detected one. */
    getPricing: build.query<PricingResult, { region: RegionCode; tz?: string }>({
      query: ({ region, tz }) => ({ url: "/public/pricing", params: { region, tz }, skipAuth: true }),
      providesTags: ["Pricing"],
    }),
  }),
});

export const { useGetPricingQuery } = pricingApi;
