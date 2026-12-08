import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { ActivityType } from "./activity.types";

/** Admin feed UI state (kept in Redux so filters and page survive navigation). */
export type ActivityUiState = { search: string; type: ActivityType | "all"; page: number };

export const initialActivityUiState: ActivityUiState = { search: "", type: "all", page: 1 };

type FilterKey = "search" | "type";

export const activitySlice = createSlice({
  name: "activity",
  initialState: initialActivityUiState,
  reducers: {
    filterChanged(state, action: PayloadAction<{ [K in FilterKey]: { key: K; value: ActivityUiState[K] } }[FilterKey]>) {
      (state[action.payload.key] as ActivityUiState[FilterKey]) = action.payload.value;
      state.page = 1;
    },
    pageChanged(state, action: PayloadAction<number>) {
      state.page = Math.max(1, Math.floor(action.payload));
    },
  },
  selectors: { selectActivityUi: (s) => s },
});

export const { filterChanged, pageChanged } = activitySlice.actions;
export const { selectActivityUi } = activitySlice.selectors;
