"use client";

import { useEffect } from "react";

/** Last-resort boundary for unexpected render errors in any route. */
export default function RouteError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--paper)] px-6 text-center">
      <p className="section-label mb-2 text-[var(--flame-dim)]">Something went wrong</p>
      <h1 className="font-display text-3xl text-[var(--ink-text)]">We hit a snag.</h1>
      <p className="mt-3 max-w-md text-[0.95rem] text-[var(--muted-on-paper)]">
        An unexpected error occurred. Trying again usually fixes it.
        {error.digest ? <span className="mt-2 block font-mono text-[0.7rem]">Reference: {error.digest}</span> : null}
      </p>
      <button onClick={reset} className="mt-6 rounded-full bg-[var(--ink)] px-6 py-3 text-sm font-semibold text-[var(--paper-text)] hover:bg-black">
        Try again
      </button>
    </div>
  );
}
