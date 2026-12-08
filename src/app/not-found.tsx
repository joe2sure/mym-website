import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--paper)] px-6 text-center">
      <p className="section-label mb-2 text-[var(--flame-dim)]">404</p>
      <h1 className="font-display text-3xl text-[var(--ink-text)]">That page isn&apos;t here.</h1>
      <p className="mt-3 max-w-md text-[0.95rem] text-[var(--muted-on-paper)]">The link may be old, or the address mistyped.</p>
      <Link href="/" className="mt-6 rounded-full bg-[var(--ink)] px-6 py-3 text-sm font-semibold text-[var(--paper-text)] hover:bg-black">
        Back to Meet Your Match
      </Link>
    </div>
  );
}
