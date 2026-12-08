"use client";

import { motion, AnimatePresence } from "framer-motion";
import { usePricing } from "@/modules/pricing";

export function RegionSelector() {
  const { regions, view, isLoading, isSwitching, switchFailed, selectRegion } = usePricing();
  const active = regions.find((r: any) => r.code === view?.activeCode);

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-wrap gap-2" aria-busy={isLoading}>
        {isLoading
          ? Array.from({ length: 5 }, (_, i) => <span key={i} className="h-8 w-16 animate-pulse rounded-full bg-[var(--paper-line)]/60" aria-hidden />)
          : regions.map((r: any) => {
              const isActive = r.code === view?.activeCode;
              return (
                <button
                  key={r.code}
                  onClick={() => selectRegion(r.code)}
                  aria-pressed={isActive}
                  className={`flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[0.78rem] font-medium transition-colors ${
                    isActive
                      ? "border-[var(--flame)] bg-[var(--flame)]/10 text-[var(--flame-dim)]"
                      : "border-[var(--paper-line)] text-[var(--muted-on-paper)] hover:border-[var(--ink-text)]/30"
                  }`}
                >
                  <span aria-hidden>{r.flag}</span>
                  {r.shortLabel}
                </button>
              );
            })}
      </div>

      <div className="h-4 text-[0.76rem] text-[var(--muted-on-paper)]" aria-live="polite">
        <AnimatePresence mode="wait">
          {isLoading ? (
            <motion.span key="detecting" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="font-mono">
              Detecting your region…
            </motion.span>
          ) : switchFailed ? (
            <motion.span key="failed" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              Couldn&apos;t load prices for that region. Please try again.
            </motion.span>
          ) : active ? (
            <motion.span key={`${active.code}-${isSwitching}`} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              {isSwitching ? "Loading prices…" : <>Prices shown in <strong className="text-[var(--ink-text)]">{active.currency}</strong> for {active.label}</>}
            </motion.span>
          ) : null}
        </AnimatePresence>
      </div>
    </div>
  );
}
