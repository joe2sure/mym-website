import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { InvestorStatus } from "./investors.types";

/** Admin list UI state (kept in Redux so filters and page survive navigation). `demo` mirrors the dropdown: all / yes / no. */
export type InvestorsUiState = {
  search: string;
  status: InvestorStatus | "all";
  demo: "all" | "yes" | "no";
  page: number;
};

export const initialInvestorsUiState: InvestorsUiState = { search: "", status: "all", demo: "all", page: 1 };

type FilterKey = "search" | "status" | "demo";

export const investorsSlice = createSlice({
  name: "investors",
  initialState: initialInvestorsUiState,
  reducers: {
    filterChanged(state, action: PayloadAction<{ [K in FilterKey]: { key: K; value: InvestorsUiState[K] } }[FilterKey]>) {
      (state[action.payload.key] as InvestorsUiState[FilterKey]) = action.payload.value;
      state.page = 1;
    },
    pageChanged(state, action: PayloadAction<number>) {
      state.page = Math.max(1, Math.floor(action.payload));
    },
  },
  selectors: { selectInvestorsUi: (s) => s },
});

export const { filterChanged, pageChanged } = investorsSlice.actions;
export const { selectInvestorsUi } = investorsSlice.selectors;
