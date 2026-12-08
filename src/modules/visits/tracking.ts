import type { AppStore } from "@/store/store";
import { visitsApi } from "./visits.api";
import { createVisitReporter, isRetryableError, localQueueStorage } from "./visit-reporter";

/** Wires the reporter to the API. `track: false` keeps beacon results out of the Redux store (they would only accumulate). */
export function createStoreVisitReporter(store: Pick<AppStore, "dispatch">) {
  return createVisitReporter({
    storage: localQueueStorage(),
    isRetryable: isRetryableError,
    async send(item) {
      const res = await store.dispatch(visitsApi.endpoints.trackVisit.initiate(item, { track: false }));
      if ("error" in res && res.error) throw res.error;
    },
    async sendBatch(items) {
      const res = await store.dispatch(visitsApi.endpoints.trackVisitBatch.initiate({ visits: items }, { track: false }));
      if ("error" in res && res.error) throw res.error;
    },
  });
}
