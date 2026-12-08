"use client";

import { useState, type FormEvent } from "react";
import { useSubmitInvestor } from "../use-submit-investor";
import { TICKET_SIZES, type SubmitInvestorResult, type TicketSize } from "../investors.types";

const input =
  "w-full rounded-full border border-[var(--paper-line)] bg-white/70 px-5 py-3.5 text-sm text-[var(--ink-text)] placeholder:text-[var(--muted-on-paper)] focus:border-[var(--flame-dim)] focus:outline-none";

function FieldError({ id, message }: { id: string; message?: string }) {
  return message ? (
    <p id={id} className="mt-1.5 px-4 text-left text-[0.78rem] text-rose-600">
      {message}
    </p>
  ) : null;
}

/** "For investors" form (light section) → `POST /investors`. */
export function InvestorForm() {
  const { submit, isLoading } = useSubmitInvestor();
  const [name, setName] = useState("");
  const [fund, setFund] = useState("");
  const [email, setEmail] = useState("");
  const [requestedAmount, setRequestedAmount] = useState<TicketSize>("$250k–$500k");
  const [wantsDemo, setWantsDemo] = useState(true);
  const [honeypot, setHoneypot] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [done, setDone] = useState<SubmitInvestorResult | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim() || !fund.trim() || !email.trim() || isLoading) return;
    setError(null);
    setFieldErrors({});
    const outcome = await submit({ name, fund, email, requestedAmount, wantsDemo, website: honeypot });
    if (outcome.ok) {
      setDone(outcome.result);
      return;
    }
    if (Object.keys(outcome.fieldErrors).length > 0) setFieldErrors(outcome.fieldErrors);
    else setError(outcome.message);
  }

  if (done) {
    return (
      <div className="rounded-2xl border border-[var(--paper-line)] bg-white/60 p-6" role="status">
        <p className="font-display text-lg text-[var(--ink-text)]">Thanks, {done.name}.</p>
        <p className="mt-2 text-[0.85rem] text-[var(--muted-on-paper)]">
          {done.wantsDemo
            ? "The deck, data room link, and a demo time will be in your inbox within one business day."
            : "The deck and data room link are on their way to your inbox within one business day."}
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3" noValidate>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <input type="text" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" autoComplete="name" aria-invalid={!!fieldErrors.name} className={input} />
          <FieldError id="investor-name-error" message={fieldErrors.name} />
        </div>
        <div>
          <input type="text" required value={fund} onChange={(e) => setFund(e.target.value)} placeholder="Fund / firm" autoComplete="organization" aria-invalid={!!fieldErrors.fund} className={input} />
          <FieldError id="investor-fund-error" message={fieldErrors.fund} />
        </div>
      </div>

      <div>
        <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@fund.com" autoComplete="email" aria-invalid={!!fieldErrors.email} className={input} />
        <FieldError id="investor-email-error" message={fieldErrors.email} />
      </div>

      <select
        value={requestedAmount}
        onChange={(e) => setRequestedAmount(e.target.value as TicketSize)}
        aria-label="Ticket size"
        className="w-full rounded-full border border-[var(--paper-line)] bg-white/70 px-5 py-3 text-sm text-[var(--ink-text)] focus:border-[var(--flame-dim)] focus:outline-none"
      >
        {TICKET_SIZES.map((a) => (
          <option key={a} value={a}>
            Ticket size: {a}
          </option>
        ))}
      </select>

      <label className="flex items-center gap-2 px-2 text-[0.83rem] text-[var(--muted-on-paper)]">
        <input type="checkbox" checked={wantsDemo} onChange={(e) => setWantsDemo(e.target.checked)} className="h-4 w-4 rounded border-[var(--paper-line)] accent-[var(--flame)]" />
        I&apos;d like a live product demo
      </label>

      {/* Honeypot: invisible to people, tempting to bots. The server silently discards submissions that fill it. */}
      <input type="text" name="website" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 opacity-0" />

      {error && (
        <p role="alert" className="px-4 text-left text-[0.8rem] text-rose-600">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={isLoading}
        className="shrink-0 rounded-full bg-[var(--ink)] px-6 py-3.5 text-sm font-semibold text-[var(--paper-text)] transition-colors hover:bg-black disabled:opacity-60"
      >
        {isLoading ? "Sending…" : "Request the deck"}
      </button>
    </form>
  );
}
