import { isApiError } from "@/core/api/errors";
import type { VisitPayload } from "./visits.types";

export type QueueStorage = { load(): VisitPayload[]; save(items: VisitPayload[]): void };

export type ReporterDeps = {
  send(item: VisitPayload): Promise<void>;
  sendBatch(items: VisitPayload[]): Promise<void>;
  storage: QueueStorage;
  /** Whether a failed send is worth retrying later (offline / server trouble) rather than dropping. */
  isRetryable(error: unknown): boolean;
  /** Oldest views are discarded beyond this many (default 200). */
  maxQueue?: number;
  /** Server accepts at most 50 per batch. */
  batchSize?: number;
};

/** Network failures, rate limits and 5xx are retried later; any other 4xx means the data itself is bad, so retrying is pointless. */
export const isRetryableError = (e: unknown): boolean => isApiError(e) && (e.status === 0 || e.status === 429 || e.status >= 500);

/**
 * Reports page views reliably without ever getting in the page's way:
 * send now → if the network/server fails, keep it in a small persistent queue → flush the queue when we're back
 * (on the next successful send, on app start, or when the browser reports it is online).
 */
export function createVisitReporter(deps: ReporterDeps) {
  const maxQueue = deps.maxQueue ?? 200;
  const batchSize = Math.min(deps.batchSize ?? 50, 50);
  let flushing: Promise<void> | null = null;

  const enqueue = (item: VisitPayload) => deps.storage.save([...deps.storage.load(), item].slice(-maxQueue));

  async function drain(): Promise<void> {
    for (;;) {
      const queue = deps.storage.load();
      if (queue.length === 0) return;
      const batch = queue.slice(0, batchSize);
      try {
        await deps.sendBatch(batch);
      } catch (e) {
        if (deps.isRetryable(e)) return; // keep everything; try again later
        // otherwise the batch is rejected as invalid — drop it so one bad item can't block the queue forever
      }
      // Views queued while we were sending are appended after these, so removing from the head is safe.
      deps.storage.save(deps.storage.load().slice(batch.length));
    }
  }

  /** One flush at a time (several triggers can fire together: start-up, `online`, a successful send). */
  const flush = (): Promise<void> => (flushing ??= drain().finally(() => (flushing = null)));

  async function report(item: VisitPayload): Promise<void> {
    try {
      await deps.send(item);
    } catch (e) {
      if (deps.isRetryable(e)) enqueue(item);
      return;
    }
    if (deps.storage.load().length > 0) void flush(); // we're clearly online — catch up
  }

  return { report, flush };
}

/** localStorage-backed queue. Tolerates blocked storage and corrupt data (both just mean "no queue"). */
export const QUEUE_KEY = "mym_visit_queue_v1";

export function localQueueStorage(): QueueStorage {
  return {
    load() {
      try {
        const raw = typeof localStorage === "undefined" ? null : localStorage.getItem(QUEUE_KEY);
        const parsed: unknown = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? (parsed.filter((v) => v && typeof (v as VisitPayload).path === "string") as VisitPayload[]) : [];
      } catch {
        return [];
      }
    },
    save(items) {
      try {
        if (typeof localStorage === "undefined") return;
        if (items.length === 0) localStorage.removeItem(QUEUE_KEY);
        else localStorage.setItem(QUEUE_KEY, JSON.stringify(items));
      } catch {
        /* storage full or blocked: tracking must never break the page */
      }
    },
  };
}
