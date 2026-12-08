"use client";

import { useState, type FormEvent } from "react";
import { COUNTRIES } from "@/core/lib/countries";
import { useJoinWaitlist } from "../use-join-waitlist";
import { TIERS, TIER_LABEL, type JoinWaitlistResult } from "../waitlist.types";
import type { Tier } from "@/modules/auth";

const field =
  "w-full rounded-full border border-white/15 bg-white/5 px-4 py-3 text-sm text-[var(--paper-text)] focus:border-[var(--flame)] focus:outline-none [&>option]:text-black";

/** Landing-page signup form (dark section). Talks to `POST /waitlist` through the waitlist module. */
export function WaitlistForm() {
  const { join, isLoading } = useJoinWaitlist();
  const [email, setEmail] = useState("");
  const [tier, setTier] = useState<Tier>("plus");
  const [country, setCountry] = useState(COUNTRIES[0].name);
  const [honeypot, setHoneypot] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [done, setDone] = useState<JoinWaitlistResult | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!email.trim() || isLoading) return;
    setError(null);
    setEmailError(null);
    const outcome = await join({ email, tier, country, website: honeypot });
    if (outcome.ok) {
      setDone(outcome.result);
      return;
    }
    if (outcome.fieldErrors.email) setEmailError(outcome.fieldErrors.email);
    else setError(outcome.message);
  }

  if (done) {
    return (
      <div className="rounded-2xl border border-white/10 bg-white/5 p-6" role="status">
        <p className="font-display text-lg text-[var(--paper-text)]">You&apos;re on the list.</p>
        <p className="mt-2 text-[0.85rem] text-[var(--muted-on-ink)]">
          We&apos;ll email {done.email} when {TIER_LABEL[done.tier]} opens up in {done.country}. No spam, just launch news.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3" noValidate>
      <div>
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@email.com"
          autoComplete="email"
          aria-invalid={emailError !== null}
          aria-describedby={emailError ? "waitlist-email-error" : undefined}
          className="w-full rounded-full border border-white/15 bg-white/5 px-5 py-3.5 text-sm text-[var(--paper-text)] placeholder:text-white/35 focus:border-[var(--flame)] focus:outline-none"
        />
        {emailError && (
          <p id="waitlist-email-error" className="mt-1.5 px-4 text-left text-[0.78rem] text-rose-300">
            {emailError}
          </p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <select value={tier} onChange={(e) => setTier(e.target.value as Tier)} className={field} aria-label="Plan">
          {TIERS.map((t) => (
            <option key={t} value={t}>
              {TIER_LABEL[t]}
            </option>
          ))}
        </select>
        <select value={country} onChange={(e) => setCountry(e.target.value)} className={field} aria-label="Country">
          {COUNTRIES.map((c) => (
            <option key={c.name} value={c.name}>
              {c.flag} {c.name}
            </option>
          ))}
        </select>
      </div>

      {/* Honeypot: invisible to people, tempting to bots. The server silently discards submissions that fill it. */}
      <input
        type="text"
        name="website"
        value={honeypot}
        onChange={(e) => setHoneypot(e.target.value)}
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="absolute -left-[9999px] h-0 w-0 opacity-0"
      />

      {error && (
        <p role="alert" className="px-4 text-left text-[0.8rem] text-rose-300">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={isLoading}
        className="shrink-0 rounded-full bg-[var(--flame)] px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-[var(--flame-dim)] disabled:opacity-60"
      >
        {isLoading ? "Joining…" : "Join the waitlist"}
      </button>
    </form>
  );
}
