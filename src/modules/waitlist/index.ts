/** Public API of the waitlist module — import from "@/modules/waitlist". */
export { WaitlistForm } from "./components/waitlist-form";
export { WaitlistAdmin } from "./components/waitlist-admin";
export { waitlistSlice } from "./waitlist.slice";
export { WAITLIST_STATUSES, WAITLIST_STATUS_LABEL, TIER_LABEL, TIERS } from "./waitlist.types";
export type { WaitlistEntry, WaitlistStatus, WaitlistSource, JoinWaitlistRequest, JoinWaitlistResult } from "./waitlist.types";

