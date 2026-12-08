import type { ActivityUiState } from "./activity.slice";
import type { ActivityFilters, ActivityListArgs } from "./activity.types";

export const ACTIVITY_PAGE_SIZE = 25;

export function toFilters(ui: Pick<ActivityUiState, "search" | "type">): ActivityFilters {
  const search = ui.search.trim();
  return { search: search || undefined, type: ui.type === "all" ? undefined : ui.type };
}

export const toListArgs = (ui: ActivityUiState): ActivityListArgs => ({ ...toFilters(ui), page: ui.page, limit: ACTIVITY_PAGE_SIZE });
