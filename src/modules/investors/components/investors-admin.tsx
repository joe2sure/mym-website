"use client";

import { StatusBadge, TableToolbar, Pagination } from "@/modules/admin";
import { getErrorMessage } from "@/core/api/errors";
import { useInvestorsAdmin } from "../use-investors-admin";
import { INVESTOR_STATUSES, INVESTOR_STATUS_LABEL, type InvestorStatus } from "../investors.types";

const COLUMNS = 7;

/** The whole admin investors screen: server-side search/filter/pagination, status changes, removal and CSV export. */
export function InvestorsAdmin() {
  const v = useInvestorsAdmin();

  return (
    <div>
      <p className="section-label mb-2 text-[var(--flame-dim)]">Admin</p>
      <h1 className="font-display text-3xl text-[var(--ink-text)]">Investors</h1>
      <p className="mt-2 max-w-lg text-[0.9rem] text-[var(--muted-on-paper)]">
        Funds and angels who&apos;ve requested the deck or a live demo.
      </p>

      <div className="mt-6 flex flex-col gap-4">
        <TableToolbar
          search={v.searchInput}
          onSearch={v.setSearchInput}
          searchPlaceholder="Search by name, fund, or email…"
          resultCount={v.pageInfo?.total ?? 0}
          onExport={() => void v.exportFiltered()}
          filters={[
            {
              label: "Status",
              value: v.ui.status,
              onChange: (value) => v.setFilter("status", value),
              options: [{ value: "all", label: "All statuses" }, ...INVESTOR_STATUSES.map((s) => ({ value: s, label: INVESTOR_STATUS_LABEL[s] }))],
            },
            {
              label: "Demo",
              value: v.ui.demo,
              onChange: (value) => v.setFilter("demo", value),
              options: [
                { value: "all", label: "Demo: all" },
                { value: "yes", label: "Wants demo" },
                { value: "no", label: "No demo" },
              ],
            },
          ]}
        />
        {v.isExporting && <p className="text-[0.78rem] text-[var(--muted-on-paper)]">Preparing your export…</p>}

        {v.actionError && (
          <div role="alert" className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-[0.82rem] text-rose-700">
            <span>{v.actionError}</span>
            <button onClick={v.dismissError} className="font-semibold underline underline-offset-2">
              Dismiss
            </button>
          </div>
        )}

        <div className={`overflow-x-auto rounded-2xl border border-[var(--paper-line)] bg-[var(--paper-soft)] transition-opacity ${v.isFetching && !v.isLoading ? "opacity-70" : ""}`}>
          <table className="w-full text-left text-[0.85rem]">
            <thead>
              <tr className="border-b border-[var(--paper-line)] text-[0.72rem] uppercase tracking-wide text-[var(--muted-on-paper)]">
                <th className="px-4 py-3 font-medium">Name</th>
                <th className="px-4 py-3 font-medium">Fund</th>
                <th className="px-4 py-3 font-medium">Ticket</th>
                <th className="px-4 py-3 font-medium">Demo?</th>
                <th className="px-4 py-3 font-medium">Submitted</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium"></th>
              </tr>
            </thead>
            <tbody>
              {v.isLoading &&
                Array.from({ length: 5 }, (_, i) => (
                  <tr key={i} aria-hidden className="border-b border-[var(--paper-line)] last:border-0">
                    <td colSpan={COLUMNS} className="px-4 py-3">
                      <div className="h-5 animate-pulse rounded bg-[var(--paper-line)]/60" />
                    </td>
                  </tr>
                ))}

              {v.isError && !v.isLoading && v.leads.length === 0 && (
                <tr>
                  <td colSpan={COLUMNS} className="px-4 py-10 text-center text-[var(--muted-on-paper)]">
                    {getErrorMessage(v.error, "Couldn't load the investor leads.")}{" "}
                    <button onClick={() => void v.refetch()} className="font-semibold text-[var(--ink-text)] underline underline-offset-2">
                      Try again
                    </button>
                  </td>
                </tr>
              )}

              {v.leads.map((l) => (
                <tr key={l.id} className="border-b border-[var(--paper-line)] last:border-0">
                  <td className="px-4 py-3 text-[var(--ink-text)]">
                    {l.name}
                    <div className="text-[0.72rem] text-[var(--muted-on-paper)]">{l.email}</div>
                  </td>
                  <td className="px-4 py-3 text-[var(--muted-on-paper)]">{l.fund}</td>
                  <td className="px-4 py-3 text-[var(--muted-on-paper)]">{l.requestedAmount}</td>
                  <td className="px-4 py-3 text-[var(--muted-on-paper)]">{l.wantsDemo ? "Yes" : "No"}</td>
                  <td className="px-4 py-3 text-[var(--muted-on-paper)]">{new Date(l.createdAt).toLocaleDateString()}</td>
                  <td className="px-4 py-3">
                    <select
                      value={l.status}
                      aria-label={`Status for ${l.name}`}
                      onChange={(ev) => void v.patch(l, { status: ev.target.value as InvestorStatus })}
                      className="rounded-full border border-[var(--paper-line)] bg-white px-2.5 py-1 text-[0.75rem] focus:outline-none"
                    >
                      {INVESTOR_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {INVESTOR_STATUS_LABEL[s]}
                        </option>
                      ))}
                    </select>
                    <span className="ml-2 hidden sm:inline-block">
                      <StatusBadge status={l.status} label={INVESTOR_STATUS_LABEL[l.status]} />
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => {
                        if (window.confirm(`Remove ${l.name} (${l.fund})?`)) void v.remove(l);
                      }}
                      className="text-[0.78rem] font-semibold text-rose-600 hover:text-rose-700"
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              ))}

              {!v.isLoading && !v.isError && v.leads.length === 0 && (
                <tr>
                  <td colSpan={COLUMNS} className="px-4 py-10 text-center text-[var(--muted-on-paper)]">
                    No leads match these filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <Pagination page={v.ui.page} totalPages={v.pageInfo?.totalPages ?? 1} onChange={v.setPage} />
      </div>
    </div>
  );
}
