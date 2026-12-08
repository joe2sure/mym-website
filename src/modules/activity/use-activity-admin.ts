"use client";

import { useCallback, useMemo } from "react";
import { downloadCSV } from "@/core/lib/csv";
import { useActionRunner, useListControls } from "@/core/lib/use-list-controls";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { useExportActivityCsvMutation, useGetActivityQuery } from "./activity.api";
import { toFilters, toListArgs } from "./activity.filters";
import { filterChanged, pageChanged, selectActivityUi } from "./activity.slice";

export function useActivityAdmin() {
  const dispatch = useAppDispatch();
  const ui = useAppSelector(selectActivityUi);
  const args = useMemo(() => toListArgs(ui), [ui]);

  const list = useGetActivityQuery(args);
  const [exportCsv, { isLoading: isExporting }] = useExportActivityCsvMutation();

  const onSearch = useCallback((value: string) => void dispatch(filterChanged({ key: "search", value })), [dispatch]);
  const onPage = useCallback((page: number) => void dispatch(pageChanged(page)), [dispatch]);
  const { searchInput, setSearchInput } = useListControls({ search: ui.search, page: ui.page, totalPages: list.data?.page.totalPages, onSearch, onPage });
  const { actionError, run, dismissError } = useActionRunner();

  const exportFiltered = useCallback(
    () =>
      run(async () => {
        const csv = await exportCsv(toFilters(ui)).unwrap();
        downloadCSV(`mym-activity-${new Date().toISOString().slice(0, 10)}.csv`, csv);
      }, "Couldn't export the activity feed."),
    [run, exportCsv, ui],
  );

  return {
    ui,
    searchInput,
    setSearchInput,
    setType: (value: string) => dispatch(filterChanged({ key: "type", value } as Parameters<typeof filterChanged>[0])),
    setPage: onPage,
    events: list.data?.items ?? [],
    pageInfo: list.data?.page,
    isLoading: list.isLoading,
    isFetching: list.isFetching,
    isError: list.isError,
    error: list.error,
    refetch: list.refetch,
    isExporting,
    actionError,
    dismissError,
    exportFiltered,
  };
}
