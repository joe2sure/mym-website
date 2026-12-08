import { api } from "@/core/api/api";
import type { ApiMeta } from "@/core/api/base-query";
import type { Paginated } from "@/core/api/types";
import type {
  InvestorFilters,
  InvestorLead,
  InvestorListArgs,
  InvestorPatch,
  SubmitInvestorRequest,
  SubmitInvestorResult,
} from "./investors.types";

const LIST = { type: "Investor" as const, id: "LIST" };

export const investorsApi = api.injectEndpoints({
  endpoints: (build) => ({
    /** Public "Request the deck" form. Never reveals whether the email already had a lead. */
    submitInvestor: build.mutation<SubmitInvestorResult, SubmitInvestorRequest>({
      query: (body) => ({ url: "/investors", method: "POST", body, skipAuth: true }),
    }),

    /* ------------------------------ admin ------------------------------ */
    getInvestors: build.query<Paginated<InvestorLead>, InvestorListArgs>({
      query: (args) => ({ url: "/admin/investors", params: { ...args } }),
      transformResponse: (items: InvestorLead[], meta: ApiMeta | undefined, args) => ({
        items,
        page: meta?.page ?? { page: args.page, limit: args.limit, total: items.length, totalPages: 1 },
      }),
      providesTags: (res) => [LIST, ...(res?.items ?? []).map((l) => ({ type: "Investor" as const, id: l.id }))],
    }),

    updateInvestor: build.mutation<InvestorLead, { id: string; patch: InvestorPatch }>({
      query: ({ id, patch }) => ({ url: `/admin/investors/${id}`, method: "PATCH", body: patch }),
      onQueryStarted: (arg, lifecycle) => applyOptimisticPatch(arg, lifecycle),
      invalidatesTags: (_res, _err, { id }) => [{ type: "Investor", id }, "Activity", "Analytics"],
    }),

    removeInvestor: build.mutation<{ removed: boolean }, { id: string }>({
      query: ({ id }) => ({ url: `/admin/investors/${id}`, method: "DELETE" }),
      invalidatesTags: [LIST, "Activity", "Analytics"],
    }),

    /** CSV text for the given filters (server-side, up to 20k rows). An action, so not cached. */
    exportInvestorsCsv: build.mutation<string, InvestorFilters>({
      query: (filters) => ({ url: "/admin/investors/export.csv", params: { ...filters }, responseType: "text" }),
    }),
  }),
});

/** Shows an edit immediately in every cached page that contains the lead; undone if the server refuses. */
async function applyOptimisticPatch(
  { id, patch }: { id: string; patch: InvestorPatch },
  { dispatch, getState, queryFulfilled }: { dispatch: (action: never) => unknown; getState: () => unknown; queryFulfilled: Promise<unknown> },
): Promise<void> {
  const undo: Array<() => void> = [];
  const cached = investorsApi.util.selectInvalidatedBy(getState() as Parameters<typeof investorsApi.util.selectInvalidatedBy>[0], [{ type: "Investor", id }]);
  for (const entry of cached) {
    if (entry.endpointName !== "getInvestors") continue;
    const result = dispatch(
      investorsApi.util.updateQueryData("getInvestors", entry.originalArgs as InvestorListArgs, (draft) => {
        const row = draft.items.find((l) => l.id === id);
        if (row) Object.assign(row, patch);
      }) as never,
    ) as { undo: () => void };
    undo.push(result.undo);
  }
  try {
    await queryFulfilled;
  } catch {
    undo.forEach((fn) => fn());
  }
}

export const {
  useSubmitInvestorMutation,
  useGetInvestorsQuery,
  useUpdateInvestorMutation,
  useRemoveInvestorMutation,
  useExportInvestorsCsvMutation,
} = investorsApi;
