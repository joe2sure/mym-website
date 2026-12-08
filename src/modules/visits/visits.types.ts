/** One page view as reported by the browser (`POST /visits`). The server derives device, referrer type and (via CDN headers) country itself. */
export type VisitPayload = {
  path: string;
  /** Anonymous per-tab-session id (never tied to a login). */
  sessionId?: string;
  /** Raw `document.referrer`; the server classifies it as direct / search / social / referral. */
  referrerUrl?: string;
  /** Hint only — a CDN geo header, when present, wins on the server. */
  country?: string;
  /** When the view happened on this device (ISO). Lets a queued view keep its true time. */
  occurredAt?: string;
};

export type TrackVisitResult = { accepted: true };
export type TrackVisitBatchResult = { received: number; recorded: number };
