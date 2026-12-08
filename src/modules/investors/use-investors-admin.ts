"use client";

import { useCallback, useMemo } from "react";
import { downloadCSV } from "@/core/lib/csv";
import { useActionRunner, useListControls } from "@/core/lib/use-list-controls";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { useExportInvestorsCsvMutation, useGetInvestorsQuery, useRemoveInvestorMutation, useUpdateInvestorMutation } from "./investors.api";
import { toFilters, toListArgs } from "./investors.filters";
import { filterChanged, pageChanged, selectInvestorsUi } from "./investors.slice";
import type { InvestorLead, InvestorPatch } from "./investors.types";

/** Everything the admin investors screen needs: server-driven list, filters, row actions and CSV export. */
export function useInvestorsAdmin() {
  const dispatch = useAppDispatch();
  const ui = useAppSelector(selectInvestorsUi);
  const args = useMemo(() => toListArgs(ui), [ui]);

  const list = useGetInvestorsQuery(args);
  const [updateLead] = useUpdateInvestorMutation();
  const [removeLead] = useRemoveInvestorMutation();
  const [exportCsv, { isLoading: isExporting }] = useExportInvestorsCsvMutation();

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
    (lead: InvestorLead, change: InvestorPatch) => run(() => updateLead({ id: lead.id, patch: change }).unwrap(), `Couldn't update ${lead.name}.`),
    [run, updateLead],
  );
  const remove = useCallback(
    (lead: InvestorLead) => run(() => removeLead({ id: lead.id }).unwrap(), `Couldn't remove ${lead.name}.`),
    [run, removeLead],
  );
  const exportFiltered = useCallback(
    () =>
      run(async () => {
        const csv = await exportCsv(toFilters(ui)).unwrap();
        downloadCSV(`mym-investors-${new Date().toISOString().slice(0, 10)}.csv`, csv);
      }, "Couldn't export the investor leads."),
    [run, exportCsv, ui],
  );

  return {
    ui,
    searchInput,
    setSearchInput,
    setFilter: (key: "status" | "demo", value: string) => dispatch(filterChanged({ key, value } as Parameters<typeof filterChanged>[0])),
    setPage: onPage,
    leads: list.data?.items ?? [],
    pageInfo: list.data?.page,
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
