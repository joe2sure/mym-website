"use client";

import { browserTimeZone, useGetBootstrapQuery } from "@/modules/public";
import type { PublicContent } from "./content.types";

type Group = Exclude<keyof PublicContent, "meta">;

/**
 * One hook per landing section. All of them read the SAME cached bootstrap request, so the page makes one call.
 * There is deliberately no local fallback: what the visitor sees is exactly what the server returns.
 *   items     → [] until loaded (render a skeleton while `isLoading`, nothing if loaded-and-empty)
 *   isDemo    → true when any returned item is flagged `illustrative` (label it honestly in the UI)
 */
function useGroup<G extends Group>(group: G) {
  const { items, isDemo, isLoading, isError, refetch } = useGetBootstrapQuery({ tz: browserTimeZone() }, {
    selectFromResult: ({ data, isLoading, isError }) => ({
      items: data?.content[group] as PublicContent[G] | undefined,
      isDemo: data ? (data.content[group] as { illustrative?: true }[]).some((i) => i.illustrative) : false,
      isLoading,
      isError,
    }),
  });
  return { items: (items ?? EMPTY) as PublicContent[G], isDemo, isLoading, isError, refetch };
}

const EMPTY: never[] = [];

export const useFeatures = () => useGroup("features");
export const useSteps = () => useGroup("steps");
export const useMetrics = () => useGroup("metrics");
export const useTestimonials = () => useGroup("testimonials");
export const useMarketStats = () => useGroup("marketStats");
export const useRevenueStreams = () => useGroup("revenueStreams");
export const useLiveEvents = () => useGroup("liveEvents");
