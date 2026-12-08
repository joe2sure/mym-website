import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { Tier } from "@/modules/auth";
import type { WaitlistStatus } from "./waitlist.types";

/** Admin list UI state. Lives in Redux so filters and page survive navigating away and back. */
export type WaitlistUiState = {
  search: string;
  tier: Tier | "all";
  status: WaitlistStatus | "all";
  country: string | "all";
  page: number;
};

export const initialWaitlistUiState: WaitlistUiState = { search: "", tier: "all", status: "all", country: "all", page: 1 };

type FilterKey = "search" | "tier" | "status" | "country";

export const waitlistSlice = createSlice({
  name: "waitlist",
  initialState: initialWaitlistUiState,
  reducers: {
    filterChanged(state, action: PayloadAction<{ [K in FilterKey]: { key: K; value: WaitlistUiState[K] } }[FilterKey]>) {
      (state[action.payload.key] as WaitlistUiState[FilterKey]) = action.payload.value;
      state.page = 1; // a new filter always starts from the first page
    },
    pageChanged(state, action: PayloadAction<number>) {
      state.page = Math.max(1, Math.floor(action.payload));
    },
  },
  selectors: { selectWaitlistUi: (s) => s },
});

export const { filterChanged, pageChanged } = waitlistSlice.actions;
export const { selectWaitlistUi } = waitlistSlice.selectors;
