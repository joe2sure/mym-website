"use client";

import { StatusBadge, TableToolbar, Pagination } from "@/modules/admin";
import { getErrorMessage } from "@/core/api/errors";
import { useWaitlistAdmin } from "../use-waitlist-admin";
import { TIERS, TIER_LABEL, WAITLIST_STATUSES, WAITLIST_STATUS_LABEL, type WaitlistStatus } from "../waitlist.types";

const COLUMNS = 6;

/** The whole admin waitlist screen: server-side search/filter/pagination, status changes, removal and CSV export. */
export function WaitlistAdmin() {
  const w = useWaitlistAdmin();

  return (
    <div>
      <p className="section-label mb-2 text-[var(--flame-dim)]">Admin</p>
      <h1 className="font-display text-3xl text-[var(--ink-text)]">Waitlist</h1>
      <p className="mt-2 max-w-lg text-[0.9rem] text-[var(--muted-on-paper)]">
        Everyone who&apos;s asked to be notified when Meet Your Match opens in their city.
      </p>

      <div className="mt-6 flex flex-col gap-4">
        <TableToolbar
          search={w.searchInput}
          onSearch={w.setSearchInput}
          searchPlaceholder="Search by email…"
          resultCount={w.pageInfo?.total ?? 0}
          onExport={() => void w.exportFiltered()}
          filters={[
            {
              label: "Tier",
              value: w.ui.tier,
              onChange: (v) => w.setFilter("tier", v),
              options: [{ value: "all", label: "All plans" }, ...TIERS.map((t) => ({ value: t, label: TIER_LABEL[t] }))],
            },
            {
              label: "Status",
              value: w.ui.status,
              onChange: (v) => w.setFilter("status", v),
              options: [{ value: "all", label: "All statuses" }, ...WAITLIST_STATUSES.map((s) => ({ value: s, label: WAITLIST_STATUS_LABEL[s] }))],
            },
            {
              label: "Country",
              value: w.ui.country,
              onChange: (v) => w.setFilter("country", v),
              options: [{ value: "all", label: "All countries" }, ...w.countries.map((c) => ({ value: c, label: c }))],
            },
          ]}
        />
        {w.isExporting && <p className="text-[0.78rem] text-[var(--muted-on-paper)]">Preparing your export…</p>}

        {w.actionError && (
          <div role="alert" className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-[0.82rem] text-rose-700">
            <span>{w.actionError}</span>
            <button onClick={w.dismissError} className="font-semibold underline underline-offset-2">
              Dismiss
            </button>
          </div>
        )}

        <div className={`overflow-x-auto rounded-2xl border border-[var(--paper-line)] bg-[var(--paper-soft)] transition-opacity ${w.isFetching && !w.isLoading ? "opacity-70" : ""}`}>
          <table className="w-full text-left text-[0.85rem]">
            <thead>
              <tr className="border-b border-[var(--paper-line)] text-[0.72rem] uppercase tracking-wide text-[var(--muted-on-paper)]">
                <th className="px-4 py-3 font-medium">Email</th>
                <th className="px-4 py-3 font-medium">Plan</th>
                <th className="px-4 py-3 font-medium">Country</th>
                <th className="px-4 py-3 font-medium">Joined</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium"></th>
              </tr>
            </thead>
            <tbody>
              {w.isLoading &&
                Array.from({ length: 5 }, (_, i) => (
                  <tr key={i} aria-hidden className="border-b border-[var(--paper-line)] last:border-0">
                    <td colSpan={COLUMNS} className="px-4 py-3">
                      <div className="h-5 animate-pulse rounded bg-[var(--paper-line)]/60" />
                    </td>
                  </tr>
                ))}

              {w.isError && !w.isLoading && w.entries.length === 0 && (
                <tr>
                  <td colSpan={COLUMNS} className="px-4 py-10 text-center text-[var(--muted-on-paper)]">
                    {getErrorMessage(w.error, "Couldn't load the waitlist.")}{" "}
                    <button onClick={() => void w.refetch()} className="font-semibold text-[var(--ink-text)] underline underline-offset-2">
                      Try again
                    </button>
                  </td>
                </tr>
              )}

              {w.entries.map((e) => (
                <tr key={e.id} className="border-b border-[var(--paper-line)] last:border-0">
                  <td className="px-4 py-3 text-[var(--ink-text)]">{e.email}</td>
                  <td className="px-4 py-3 text-[var(--muted-on-paper)]">{TIER_LABEL[e.tier]}</td>
                  <td className="px-4 py-3 text-[var(--muted-on-paper)]">{e.country}</td>
                  <td className="px-4 py-3 text-[var(--muted-on-paper)]">{new Date(e.createdAt).toLocaleDateString()}</td>
                  <td className="px-4 py-3">
                    <select
                      value={e.status}
                      aria-label={`Status for ${e.email}`}
                      onChange={(ev) => void w.patch(e, { status: ev.target.value as WaitlistStatus })}
                      className="rounded-full border border-[var(--paper-line)] bg-white px-2.5 py-1 text-[0.75rem] focus:outline-none"
                    >
                      {WAITLIST_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {WAITLIST_STATUS_LABEL[s]}
                        </option>
                      ))}
                    </select>
                    <span className="ml-2 hidden sm:inline-block">
                      <StatusBadge status={e.status} label={WAITLIST_STATUS_LABEL[e.status]} />
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => {
                        if (window.confirm(`Remove ${e.email} from the waitlist?`)) void w.remove(e);
                      }}
                      className="text-[0.78rem] font-semibold text-rose-600 hover:text-rose-700"
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              ))}

              {!w.isLoading && !w.isError && w.entries.length === 0 && (
                <tr>
                  <td colSpan={COLUMNS} className="px-4 py-10 text-center text-[var(--muted-on-paper)]">
                    No signups match these filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <Pagination page={w.ui.page} totalPages={w.pageInfo?.totalPages ?? 1} onChange={w.setPage} />
      </div>
    </div>
  );
}
