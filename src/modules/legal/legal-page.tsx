import Link from "next/link";

export const SUPPORT_EMAIL = "support@meetsyourmatch.com";

export type LegalSection = { heading: string; paragraphs?: string[]; bullets?: string[] };

export function LegalPage({ title, updated, intro, sections }: { title: string; updated: string; intro: string; sections: LegalSection[] }) {
  return (
    <main className="min-h-screen bg-[var(--paper)] px-6 py-16 text-[var(--ink-text)]">
      <article className="mx-auto max-w-2xl">
        <Link href="/" className="section-label text-[var(--flame-dim)]">Meet Your Match</Link>
        <h1 className="font-display mt-4 text-4xl">{title}</h1>
        <p className="mt-2 text-[0.82rem] text-[var(--muted-on-paper)]">Last updated {updated}</p>
        <p className="mt-6 leading-relaxed">{intro}</p>
        {sections.map((s) => (
          <section key={s.heading} className="mt-10">
            <h2 className="font-display text-2xl">{s.heading}</h2>
            {s.paragraphs?.map((p) => <p key={p} className="mt-3 leading-relaxed">{p}</p>)}
            {s.bullets && (
              <ul className="mt-3 list-disc space-y-2 pl-5 leading-relaxed">
                {s.bullets.map((b) => <li key={b}>{b}</li>)}
              </ul>
            )}
          </section>
        ))}
        <p className="mt-12 border-t border-black/10 pt-6">
          Questions: <a className="underline underline-offset-2" href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>
        </p>
      </article>
    </main>
  );
}
