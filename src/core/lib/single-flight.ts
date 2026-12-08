/**
 * Wraps an async function so concurrent callers share ONE in-flight call.
 * Used for token refresh: refresh tokens are single-use, so two tabs/requests refreshing
 * at once would make the server treat the second as token reuse.
 */
export function singleFlight<T>(fn: () => Promise<T>): () => Promise<T> {
  let inflight: Promise<T> | null = null;
  return () => {
    inflight ??= fn().finally(() => {
      inflight = null;
    });
    return inflight;
  };
}
