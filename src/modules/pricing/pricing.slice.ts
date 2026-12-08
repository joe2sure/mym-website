import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { RegionCode } from "./pricing.types";

/** Only the person's explicit choice lives here; the detected region comes from the server. */
export type PricingState = { selectedRegion: RegionCode | null };

export const pricingSlice = createSlice({
  name: "pricing",
  initialState: { selectedRegion: null } as PricingState,
  reducers: {
    regionSelected(state, action: PayloadAction<RegionCode>) {
      state.selectedRegion = action.payload;
    },
  },
  selectors: { selectSelectedRegion: (s) => s.selectedRegion },
});

export const { regionSelected } = pricingSlice.actions;
export const { selectSelectedRegion } = pricingSlice.selectors;
