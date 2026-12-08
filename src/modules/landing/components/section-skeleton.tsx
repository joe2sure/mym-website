/** Loading placeholders for server-driven sections. `tone` matches the section background. */
export function SkeletonCells({ count, tone, height = "h-36" }: { count: number; tone: "paper" | "ink"; height?: string }) {
  const bg = tone === "paper" ? "bg-[var(--paper)]" : "bg-[var(--ink)]";
  const pulse = tone === "paper" ? "bg-[var(--paper-line)]/60" : "bg-white/10";
  return (
    <>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className={`${bg} p-8`} aria-hidden>
          <div className={`${height} animate-pulse rounded-lg ${pulse}`} />
        </div>
      ))}
    </>
  );
}

/** Shown under figures that the server flags as demo/placeholder content, so they are never mistaken for real results. */
export function DemoNote({ tone, children }: { tone: "paper" | "ink"; children: React.ReactNode }) {
  return <p className={`mt-4 text-[0.7rem] ${tone === "paper" ? "text-[var(--muted-on-paper)]/80" : "text-[var(--muted-on-ink)]/70"}`}>{children}</p>;
}
