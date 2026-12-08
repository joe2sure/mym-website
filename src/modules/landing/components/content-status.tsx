"use client";

import { browserTimeZone, useGetBootstrapQuery } from "@/modules/public";

/** Slim banner shown only when the landing data could not be loaded, with a retry. */
export function ContentStatus() {
  const { isError, isFetching, refetch } = useGetBootstrapQuery({ tz: browserTimeZone() }, {
    selectFromResult: ({ isError, isFetching, data }) => ({ isError: isError && !data, isFetching }),
  });
  if (!isError) return null;
  return (
    <div role="status" className="relative z-20 bg-[var(--ink-soft)] px-6 py-2.5 text-center text-[0.8rem] text-[var(--paper-text)]">
      We couldn&apos;t load the latest content.{" "}
      <button onClick={() => void refetch()} disabled={isFetching} className="font-semibold underline underline-offset-2 disabled:opacity-60">
        {isFetching ? "Retrying…" : "Try again"}
      </button>
    </div>
  );
}
