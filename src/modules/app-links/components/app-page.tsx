import Link from "next/link";
import type { ReactNode } from "react";

/** A small centred card for pages people reach from the mobile app or an invite. */
export function AppPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[var(--paper)] px-6 py-16 text-center">
      <Link href="/" className="section-label mb-6 text-[var(--flame-dim)]">Meet Your Match</Link>
      <h1 className="font-display text-3xl text-[var(--ink-text)]">{title}</h1>
      <div className="mt-4 w-full max-w-md text-[0.95rem] text-[var(--muted-on-paper)]">{children}</div>
    </main>
  );
}
