"use client";

import { WaitlistForm } from "@/modules/waitlist";
import { InvestorForm } from "@/modules/investors";

export function CTA() {
  return (
    <>
      <section id="waitlist" className="grain bg-[var(--ink)] py-24 sm:py-28">
        <div className="mx-auto max-w-3xl px-6 text-center">
          <p className="section-label text-[var(--ember)] mb-5">Get early access</p>
          <h2 className="font-display text-balance text-3xl leading-tight text-[var(--paper-text)] sm:text-4xl">
            The next batch of members shapes who&apos;s in the room after that.
          </h2>
          <p className="mx-auto mt-5 max-w-md text-[0.95rem] leading-relaxed text-[var(--muted-on-ink)]">
            Join the waitlist and we&apos;ll let you know the moment Meet Your Match opens
            in your city.
          </p>
          <div className="mx-auto mt-9 max-w-md">
            <WaitlistForm />
          </div>
        </div>
      </section>

      <section id="investors" className="bg-[var(--paper-soft)] py-24 sm:py-28">
        <div className="mx-auto max-w-3xl px-6 text-center">
          <p className="section-label text-[var(--flame-dim)] mb-5">For investors</p>
          <h2 className="font-display text-balance text-3xl leading-tight text-[var(--ink-text)] sm:text-4xl">
            We&apos;re raising to take Meet Your Match from six metros to sixty.
          </h2>
          <p className="mx-auto mt-5 max-w-md text-[0.95rem] leading-relaxed text-[var(--muted-on-paper)]">
            Leave your details and we&apos;ll send the full deck, data room access,
            and a time to talk.
          </p>
          <div className="mx-auto mt-9 max-w-md">
            <InvestorForm />
          </div>
        </div>
      </section>
    </>
  );
}
