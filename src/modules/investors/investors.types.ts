/** Mirrors the server's investor DTOs (`investor.types.ts`, `investor.schemas.ts`). */
export const INVESTOR_STATUSES = ["new", "contacted", "demo_scheduled", "demo_completed", "committed", "passed"] as const;
export type InvestorStatus = (typeof INVESTOR_STATUSES)[number];

export const INVESTOR_STATUS_LABEL: Record<InvestorStatus, string> = {
  new: "New",
  contacted: "Contacted",
  demo_scheduled: "Demo scheduled",
  demo_completed: "Demo completed",
  committed: "Committed",
  passed: "Passed",
};

/** The exact ticket sizes the API accepts. */
export const TICKET_SIZES = ["$100k–$250k", "$250k–$500k", "$500k–$1M", "$1M–$2M", "$2M–$5M", "$5M+"] as const;
export type TicketSize = (typeof TICKET_SIZES)[number];

export type InvestorLead = {
  id: string;
  clientId: string | null;
  name: string;
  fund: string;
  email: string;
  requestedAmount: TicketSize;
  wantsDemo: boolean;
  status: InvestorStatus;
  rev: number;
  createdAt: string;
  updatedAt: string;
};

export type SubmitInvestorRequest = {
  name: string;
  fund: string;
  email: string;
  requestedAmount: TicketSize;
  wantsDemo: boolean;
  /** Honeypot — real visitors never fill this. */
  website?: string;
};
export type SubmitInvestorResult = { submitted: true; name: string; wantsDemo: boolean };

export type InvestorFilters = { search?: string; status?: InvestorStatus; wantsDemo?: boolean; requestedAmount?: TicketSize };
export type InvestorListArgs = InvestorFilters & { page: number; limit: number; sort?: "createdAt" | "name" | "fund"; order?: "asc" | "desc" };
export type InvestorPatch = Partial<Pick<InvestorLead, "status" | "requestedAmount" | "wantsDemo">>;
