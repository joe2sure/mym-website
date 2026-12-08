"use client";

import { useCallback, useEffect, useState } from "react";
import { getErrorMessage } from "@/core/api/errors";
import { useDebouncedValue } from "./use-debounced-value";

/**
 * Shared behaviour of the server-driven admin lists:
 *  - a search box that types instantly but only queries the API once the person pauses
 *  - clamping the page when the result shrinks (e.g. the last row of the last page was deleted)
 * `onSearch` / `onPage` should be stable callbacks (they are effect dependencies).
 */
export function useListControls(opts: {
  search: string;
  page: number;
  totalPages: number | undefined;
  onSearch: (value: string) => void;
  onPage: (page: number) => void;
  debounceMs?: number;
}) {
  const { search, page, totalPages, onSearch, onPage, debounceMs = 300 } = opts;
  const [searchInput, setSearchInput] = useState(search);
  const debounced = useDebouncedValue(searchInput, debounceMs);

  useEffect(() => {
    if (debounced.trim() !== search.trim()) onSearch(debounced);
  }, [debounced, search, onSearch]);

  useEffect(() => {
    if (totalPages !== undefined && page > totalPages) onPage(totalPages);
  }, [totalPages, page, onPage]);

  return { searchInput, setSearchInput };
}

/** Runs a row action, remembering the failure message so the screen can show one dismissible banner. */
export function useActionRunner() {
  const [actionError, setActionError] = useState<string | null>(null);

  const run = useCallback(async (action: () => Promise<unknown>, fallback: string) => {
    setActionError(null);
    try {
      await action();
    } catch (e) {
      setActionError(getErrorMessage(e, fallback));
    }
  }, []);

  const dismissError = useCallback(() => setActionError(null), []);
  return { actionError, run, dismissError };
}
