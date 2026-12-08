/** Public API of the investors module — import from "@/modules/investors". */
export { InvestorForm } from "./components/investor-form";
export { InvestorsAdmin } from "./components/investors-admin";
export { investorsSlice } from "./investors.slice";
export { INVESTOR_STATUSES, INVESTOR_STATUS_LABEL, TICKET_SIZES } from "./investors.types";
export type { InvestorLead, InvestorStatus, TicketSize, SubmitInvestorRequest, SubmitInvestorResult } from "./investors.types";
