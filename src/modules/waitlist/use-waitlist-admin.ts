"use client";

import { useCallback, useMemo } from "react";
import { downloadCSV } from "@/core/lib/csv";
import { useActionRunner, useListControls } from "@/core/lib/use-list-controls";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  useExportWaitlistCsvMutation,
  useGetWaitlistFacetsQuery,
  useGetWaitlistQuery,
  useRemoveWaitlistEntryMutation,
  useUpdateWaitlistEntryMutation,
} from "./waitlist.api";
import { toFilters, toListArgs } from "./waitlist.filters";
import { filterChanged, pageChanged, selectWaitlistUi } from "./waitlist.slice";
import type { WaitlistEntry, WaitlistPatch } from "./waitlist.types";

/** Everything the admin waitlist screen needs: server-driven list, filters, row actions and CSV export. */
export function useWaitlistAdmin() {
  const dispatch = useAppDispatch();
  const ui = useAppSelector(selectWaitlistUi);
  const args = useMemo(() => toListArgs(ui), [ui]);

  const list = useGetWaitlistQuery(args);
  const facets = useGetWaitlistFacetsQuery();
  const [updateEntry] = useUpdateWaitlistEntryMutation();
  const [removeEntry] = useRemoveWaitlistEntryMutation();
  const [exportCsv, { isLoading: isExporting }] = useExportWaitlistCsvMutation();

  const onSearch = useCallback((value: string) => void dispatch(filterChanged({ key: "search", value })), [dispatch]);
  const onPage = useCallback((page: number) => void dispatch(pageChanged(page)), [dispatch]);
  const { searchInput, setSearchInput } = useListControls({
    search: ui.search,
    page: ui.page,
    totalPages: list.data?.page.totalPages,
    onSearch,
    onPage,
  });
  const { actionError, run, dismissError } = useActionRunner();

  const patch = useCallback(
    (entry: WaitlistEntry, change: WaitlistPatch) => run(() => updateEntry({ id: entry.id, patch: change }).unwrap(), `Couldn't update ${entry.email}.`),
    [run, updateEntry],
  );
  const remove = useCallback(
    (entry: WaitlistEntry) => run(() => removeEntry({ id: entry.id }).unwrap(), `Couldn't remove ${entry.email}.`),
    [run, removeEntry],
  );
  const exportFiltered = useCallback(
    () =>
      run(async () => {
        const csv = await exportCsv(toFilters(ui)).unwrap();
        downloadCSV(`mym-waitlist-${new Date().toISOString().slice(0, 10)}.csv`, csv);
      }, "Couldn't export the waitlist."),
    [run, exportCsv, ui],
  );

  return {
    ui,
    searchInput,
    setSearchInput,
    setFilter: <K extends "tier" | "status" | "country">(key: K, value: string) =>
      dispatch(filterChanged({ key, value } as Parameters<typeof filterChanged>[0])),
    setPage: (page: number) => dispatch(pageChanged(page)),
    entries: list.data?.items ?? [],
    pageInfo: list.data?.page,
    countries: facets.data?.countries ?? [],
    isLoading: list.isLoading,
    isFetching: list.isFetching,
    isError: list.isError,
    error: list.error,
    refetch: list.refetch,
    isExporting,
    actionError,
    dismissError,
    patch,
    remove,
    exportFiltered,
  };
}
