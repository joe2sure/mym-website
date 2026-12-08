let cached: string | undefined | null = null;

/**
 * The browser's IANA time zone, sent as a region-detection hint. Always the same value for a page load so every
 * component shares one cache entry. `undefined` on the server (RTK Query never fetches during SSR anyway).
 */
export function browserTimeZone(): string | undefined {
  if (typeof window === "undefined") return undefined;
  if (cached === null) {
    try {
      cached = Intl.DateTimeFormat().resolvedOptions().timeZone || undefined;
    } catch {
      cached = undefined;
    }
  }
  return cached;
}
