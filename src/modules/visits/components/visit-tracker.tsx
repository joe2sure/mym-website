"use client";

import { useEffect, useMemo } from "react";
import { usePathname } from "next/navigation";
import { browserTimeZone } from "@/modules/public";
import { useAppStore } from "@/store/hooks";
import { countryHintFromTimeZone } from "../country-hint";
import { getOrCreateVisitorSessionId } from "../session-id";
import { createStoreVisitReporter } from "../tracking";

// Only the public marketing site counts as a visit — the console and auth pages are excluded so admin usage
// doesn't skew visitor numbers (the API enforces the same list).
const EXCLUDED_PREFIXES = ["/admin", "/login", "/dashboard"];

export function VisitTracker() {
  const pathname = usePathname();
  const store = useAppStore();
  const reporter = useMemo(() => createStoreVisitReporter(store), [store]);

  // Catch up on views queued while offline: at start-up and whenever the browser says we're back online.
  useEffect(() => {
    void reporter.flush();
    const onOnline = () => void reporter.flush();
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, [reporter]);

  useEffect(() => {
    if (EXCLUDED_PREFIXES.some((p) => pathname.startsWith(p))) return;

    const sessionId = getOrCreateVisitorSessionId();
    const dedupeKey = `mym_seen_${sessionId}_${pathname}`;
    try {
      if (window.sessionStorage.getItem(dedupeKey)) return;
      window.sessionStorage.setItem(dedupeKey, "1");
    } catch {
      // sessionStorage unavailable — track anyway (the API de-duplicates too)
    }

    void reporter.report({
      path: pathname,
      sessionId,
      referrerUrl: document.referrer || undefined,
      country: countryHintFromTimeZone(browserTimeZone()),
      occurredAt: new Date().toISOString(),
    });
  }, [pathname, reporter]);

  return null;
}
