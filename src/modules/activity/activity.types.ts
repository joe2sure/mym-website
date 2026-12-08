/** Mirrors the server's activity DTOs. Events are written by the server when things happen; clients only read them. */
export const ACTIVITY_TYPES = [
  "waitlist_joined",
  "waitlist_status_changed",
  "investor_submitted",
  "investor_status_changed",
  "admin_login",
  "user_login",
] as const;
export type ActivityType = (typeof ACTIVITY_TYPES)[number];

export const ACTIVITY_TYPE_LABEL: Record<ActivityType, string> = {
  waitlist_joined: "Waitlist join",
  waitlist_status_changed: "Waitlist status change",
  investor_submitted: "Investor lead",
  investor_status_changed: "Investor status change",
  admin_login: "Admin login",
  user_login: "User login",
};

export type ActivityEvent = {
  id: string;
  type: ActivityType;
  summary: string;
  /** Email of the person the event is about / done by. */
  actor: string;
  createdAt: string;
};

export type ActivityFilters = { search?: string; type?: ActivityType };
export type ActivityListArgs = ActivityFilters & { page: number; limit: number };
