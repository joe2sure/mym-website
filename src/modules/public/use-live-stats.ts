"use client";

import { useGetBootstrapQuery } from "./public.api";
import { browserTimeZone } from "./public.utils";

/** Real waitlist/country counts from the server (as opposed to the editable, possibly illustrative `metrics` content). */
export function useLiveStats() {
  return useGetBootstrapQuery({ tz: browserTimeZone() }, {
    selectFromResult: ({ data, isLoading }) => ({ stats: data?.stats, isLoading }),
  });
}
