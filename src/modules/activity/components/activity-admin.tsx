"use client";

import { TableToolbar, Pagination } from "@/modules/admin";
import { getErrorMessage } from "@/core/api/errors";
import { useActivityAdmin } from "../use-activity-admin";
import { ACTIVITY_TYPES, ACTIVITY_TYPE_LABEL, type ActivityType } from "../activity.types";

const TYPE_DOT: Record<ActivityType, string> = {
  waitlist_joined: "bg-[var(--flame)]",
  waitlist_status_changed: "bg-amber-500",
  investor_submitted: "bg-[var(--ink)]",
  investor_status_changed: "bg-violet-500",
  admin_login: "bg-emerald-500",
  user_login: "bg-slate-400",
};

/** Read-only, server-driven feed of everything that happened (signups, status changes, investor leads, logins). */
export function ActivityAdmin() {
  const a = useActivityAdmin();

  return (
    <div>
      <p className="section-label mb-2 text-[var(--flame-dim)]">Admin</p>
      <h1 className="font-display text-3xl text-[var(--ink-text)]">Activity</h1>
      <p className="mt-2 max-w-lg text-[0.9rem] text-[var(--muted-on-paper)]">
        Every waitlist join, status change, investor submission, and login — in one feed.
      </p>

      <div className="mt-6 flex flex-col gap-4">
        <TableToolbar
          search={a.searchInput}
          onSearch={a.setSearchInput}
          searchPlaceholder="Search by email or summary…"
          resultCount={a.pageInfo?.total ?? 0}
          onExport={() => void a.exportFiltered()}
          filters={[
            {
              label: "Type",
              value: a.ui.type,
              onChange: a.setType,
              options: [{ value: "all", label: "All events" }, ...ACTIVITY_TYPES.map((t) => ({ value: t, label: ACTIVITY_TYPE_LABEL[t] }))],
            },
          ]}
        />
        {a.isExporting && <p className="text-[0.78rem] text-[var(--muted-on-paper)]">Preparing your export…</p>}

        {a.actionError && (
          <div role="alert" className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-[0.82rem] text-rose-700">
            <span>{a.actionError}</span>
            <button onClick={a.dismissError} className="font-semibold underline underline-offset-2">
              Dismiss
            </button>
          </div>
        )}

        <div className={`rounded-2xl border border-[var(--paper-line)] bg-[var(--paper-soft)] transition-opacity ${a.isFetching && !a.isLoading ? "opacity-70" : ""}`}>
          <ul className="divide-y divide-[var(--paper-line)]">
            {a.isLoading &&
              Array.from({ length: 6 }, (_, i) => (
                <li key={i} aria-hidden className="px-4 py-3">
                  <div className="h-9 animate-pulse rounded bg-[var(--paper-line)]/60" />
                </li>
              ))}

            {a.events.map((e) => (
              <li key={e.id} className="flex items-start gap-3 px-4 py-3">
                <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${TYPE_DOT[e.type] ?? "bg-slate-400"}`} />
                <div className="min-w-0 flex-1">
                  <p className="text-[0.85rem] text-[var(--ink-text)]">{e.summary}</p>
                  <p className="mt-0.5 text-[0.72rem] text-[var(--muted-on-paper)]">
                    {ACTIVITY_TYPE_LABEL[e.type] ?? e.type} · {new Date(e.createdAt).toLocaleString()}
                  </p>
                </div>
              </li>
            ))}

            {a.isError && !a.isLoading && a.events.length === 0 && (
              <li className="px-4 py-10 text-center text-[0.85rem] text-[var(--muted-on-paper)]">
                {getErrorMessage(a.error, "Couldn't load the activity feed.")}{" "}
                <button onClick={() => void a.refetch()} className="font-semibold text-[var(--ink-text)] underline underline-offset-2">
                  Try again
                </button>
              </li>
            )}

            {!a.isLoading && !a.isError && a.events.length === 0 && (
              <li className="px-4 py-10 text-center text-[0.85rem] text-[var(--muted-on-paper)]">No activity matches these filters.</li>
            )}
          </ul>
        </div>

        <Pagination page={a.ui.page} totalPages={a.pageInfo?.totalPages ?? 1} onChange={a.setPage} />
      </div>
    </div>
  );
}
