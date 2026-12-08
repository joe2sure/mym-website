"use client";

import { useCallback } from "react";
import { useGetBootstrapQuery, browserTimeZone } from "@/modules/public";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { useGetPricingQuery } from "./pricing.api";
import { regionSelected, selectSelectedRegion } from "./pricing.slice";
import type { RegionCode } from "./pricing.types";
import { resolvePricingView } from "./pricing.view";

export function usePricing() {
  const dispatch = useAppDispatch();
  const tz = browserTimeZone();
  const selected = useAppSelector(selectSelectedRegion);

  const boot = useGetBootstrapQuery({ tz }, {
    selectFromResult: ({ data, isLoading, isError }) => ({ data, isLoading, isError }),
  });

  const base = boot.data && { region: boot.data.region, detectedBy: boot.data.detectedBy, plans: boot.data.plans };
  const needsOverride = selected !== null && boot.data !== undefined && selected !== boot.data.region.code;
  const override = useGetPricingQuery({ region: selected ?? "NG", tz }, { skip: !needsOverride });

  const view = resolvePricingView({ base, selected, override: needsOverride ? override.data : undefined });

  const selectRegion = useCallback((code: RegionCode) => void dispatch(regionSelected(code)), [dispatch]);

  return {
    view,
    regions: boot.data?.regions ?? [],
    isLoading: boot.isLoading,
    refetch: boot.refetch,
    isError: boot.isError,
    /** A different region was chosen and its prices are still loading. */
    isSwitching: needsOverride && override.isFetching,
    switchFailed: needsOverride && override.isError,
    selectRegion,
  };
}
