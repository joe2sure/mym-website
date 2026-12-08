"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { normalizeResetCode, RESEND_COOLDOWN_SECONDS, validateNewPassword } from "../auth.password";
import { usePasswordActions } from "../use-password";

const input =
  "rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm text-[var(--paper-text)] placeholder:text-white/30 focus:border-[var(--flame)] focus:outline-none";
const label = "font-mono text-[0.68rem] uppercase tracking-widest text-[var(--muted-on-ink)]";
const primary = "mt-1 rounded-full bg-[var(--flame)] px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-[var(--flame-dim)] disabled:opacity-60";
const errorBox = "rounded-lg border border-[var(--flame)]/30 bg-[var(--flame)]/10 px-3 py-2 text-[0.8rem] text-[var(--flame)]";

type Step = "email" | "code" | "done";

/** Two steps: ask for a code by email, then set a new password with it. The first step never reveals whether the email has an account. */
export function ForgotPasswordFlow() {
  const { requestCode, resetWithCode } = usePasswordActions();
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  async function sendCode(e?: FormEvent) {
    e?.preventDefault();
    if (!email.trim() || busy) return;
    setError(null);
    setBusy(true);
    const res = await requestCode(email);
    setBusy(false);
    if (!res.ok) return setError(res.fieldErrors.email ?? res.message);
    setNotice(res.message);
    setCooldown(RESEND_COOLDOWN_SECONDS);
    setStep("code");
  }

  async function submitReset(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setError(null);
    setFieldErrors({});

    const local: Record<string, string> = {};
    if (code.length !== 6) local.code = "Enter the 6-digit code";
    const policy = validateNewPassword(password);
    if (policy) local.newPassword = policy;
    if (!policy && password !== confirm) local.confirm = "Passwords don't match";
    if (Object.keys(local).length > 0) return setFieldErrors(local);

    setBusy(true);
    const res = await resetWithCode({ email, code, newPassword: password });
    setBusy(false);
    if (res.ok) return setStep("done");
    if (Object.keys(res.fieldErrors).length > 0) setFieldErrors(res.fieldErrors);
    else setError(res.message);
  }

  if (step === "done") {
    return (
      <div role="status">
        <h1 className="font-display text-2xl text-[var(--paper-text)]">Password updated</h1>
        <p className="mt-3 text-[0.9rem] text-[var(--muted-on-ink)]">You&apos;ve been signed out everywhere. Sign in with your new password.</p>
        <Link href="/login?notice=password-updated" className={`${primary} mt-6 block text-center`}>
          Go to sign in
        </Link>
      </div>
    );
  }

  if (step === "email") {
    return (
      <>
        <p className="section-label mb-2 text-[var(--ember)]">Account recovery</p>
        <h1 className="font-display text-2xl text-[var(--paper-text)]">Forgot your password?</h1>
        <p className="mt-2 text-[0.85rem] text-[var(--muted-on-ink)]">Enter your email and we&apos;ll send a 6-digit code.</p>
        <form onSubmit={sendCode} className="mt-6 flex flex-col gap-4" noValidate>
          <label className="flex flex-col gap-1.5">
            <span className={label}>Email</span>
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@email.com" autoComplete="email" className={input} />
          </label>
          {error && <p role="alert" className={errorBox}>{error}</p>}
          <button type="submit" disabled={busy} className={primary}>
            {busy ? "Sending…" : "Send code"}
          </button>
        </form>
        <p className="mt-6 text-center text-[0.8rem] text-[var(--muted-on-ink)]">
          <Link href="/login" className="underline underline-offset-2">Back to sign in</Link>
        </p>
      </>
    );
  }

  return (
    <>
      <p className="section-label mb-2 text-[var(--ember)]">Account recovery</p>
      <h1 className="font-display text-2xl text-[var(--paper-text)]">Check your email</h1>
      {notice && <p role="status" className="mt-2 text-[0.85rem] text-[var(--muted-on-ink)]">{notice}</p>}

      <form onSubmit={submitReset} className="mt-6 flex flex-col gap-4" noValidate>
        <label className="flex flex-col gap-1.5">
          <span className={label}>6-digit code</span>
          <input
            value={code}
            onChange={(e) => setCode(normalizeResetCode(e.target.value))}
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder="123456"
            aria-invalid={!!fieldErrors.code}
            className={`${input} tracking-[0.4em]`}
          />
          {fieldErrors.code && <span className="text-[0.78rem] text-rose-300">{fieldErrors.code}</span>}
        </label>

        <label className="flex flex-col gap-1.5">
          <span className={label}>New password</span>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" placeholder="At least 8 characters, a letter and a number" aria-invalid={!!fieldErrors.newPassword} className={input} />
          {fieldErrors.newPassword && <span className="text-[0.78rem] text-rose-300">{fieldErrors.newPassword}</span>}
        </label>

        <label className="flex flex-col gap-1.5">
          <span className={label}>Confirm new password</span>
          <input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" aria-invalid={!!fieldErrors.confirm} className={input} />
          {fieldErrors.confirm && <span className="text-[0.78rem] text-rose-300">{fieldErrors.confirm}</span>}
        </label>

        {error && <p role="alert" className={errorBox}>{error}</p>}
        <button type="submit" disabled={busy} className={primary}>
          {busy ? "Updating…" : "Set new password"}
        </button>
      </form>

      <div className="mt-6 flex items-center justify-between text-[0.8rem] text-[var(--muted-on-ink)]">
        <button type="button" onClick={() => void sendCode()} disabled={busy || cooldown > 0} className="underline underline-offset-2 disabled:no-underline disabled:opacity-60">
          {cooldown > 0 ? `Resend code in ${cooldown}s` : "Resend code"}
        </button>
        <button type="button" onClick={() => { setStep("email"); setError(null); setFieldErrors({}); setCode(""); }} className="underline underline-offset-2">
          Use a different email
        </button>
      </div>
    </>
  );
}
