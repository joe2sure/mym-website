"use client";

import { useState, type FormEvent } from "react";
import { validateNewPassword } from "../auth.password";
import { usePasswordActions } from "../use-password";

const field = "rounded-xl border border-[var(--paper-line)] bg-white px-4 py-2.5 text-sm text-[var(--ink-text)] focus:border-[var(--flame-dim)] focus:outline-none";
const label = "font-mono text-[0.68rem] uppercase tracking-widest text-[var(--muted-on-paper)]";

/** Change password + sign out of all devices. Used by the member dashboard and the admin console. */
export function AccountSecurity() {
  const { changePassword, signOutEverywhere } = usePasswordActions();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setError(null);
    const local: Record<string, string> = {};
    if (!current) local.currentPassword = "Enter your current password";
    const policy = validateNewPassword(next);
    if (policy) local.newPassword = policy;
    else if (next === current) local.newPassword = "New password must differ from the current one";
    else if (next !== confirm) local.confirm = "Passwords don't match";
    setFieldErrors(local);
    if (Object.keys(local).length > 0) return;

    setBusy(true);
    const res = await changePassword({ currentPassword: current, newPassword: next });
    setBusy(false);
    if (res.ok) return; // signed out locally: ProtectedRoute sends the person to /login with a notice
    if (Object.keys(res.fieldErrors).length > 0) setFieldErrors(res.fieldErrors);
    setError(res.message);
  }

  async function everywhere() {
    if (busy || !window.confirm("Sign out of every device, including this one?")) return;
    setError(null);
    setBusy(true);
    const res = await signOutEverywhere();
    setBusy(false);
    if (!res.ok) setError(res.message);
  }

  return (
    <section className="rounded-2xl border border-[var(--paper-line)] bg-[var(--paper-soft)] p-6">
      <h2 className="font-display text-xl text-[var(--ink-text)]">Account security</h2>
      <p className="mt-1 text-[0.82rem] text-[var(--muted-on-paper)]">Changing your password signs you out of every device.</p>

      <form onSubmit={submit} className="mt-5 flex max-w-sm flex-col gap-4" noValidate>
        <label className="flex flex-col gap-1.5">
          <span className={label}>Current password</span>
          <input type="password" value={current} onChange={(e) => setCurrent(e.target.value)} autoComplete="current-password" aria-invalid={!!fieldErrors.currentPassword} className={field} />
          {fieldErrors.currentPassword && <span className="text-[0.78rem] text-rose-600">{fieldErrors.currentPassword}</span>}
        </label>
        <label className="flex flex-col gap-1.5">
          <span className={label}>New password</span>
          <input type="password" value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" aria-invalid={!!fieldErrors.newPassword} className={field} />
          {fieldErrors.newPassword && <span className="text-[0.78rem] text-rose-600">{fieldErrors.newPassword}</span>}
        </label>
        <label className="flex flex-col gap-1.5">
          <span className={label}>Confirm new password</span>
          <input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" aria-invalid={!!fieldErrors.confirm} className={field} />
          {fieldErrors.confirm && <span className="text-[0.78rem] text-rose-600">{fieldErrors.confirm}</span>}
        </label>
        {error && <p role="alert" className="text-[0.8rem] text-rose-600">{error}</p>}
        <button type="submit" disabled={busy} className="self-start rounded-full bg-[var(--ink)] px-5 py-2.5 text-sm font-semibold text-[var(--paper-text)] hover:bg-black disabled:opacity-60">
          {busy ? "Working…" : "Change password"}
        </button>
      </form>

      <div className="mt-6 border-t border-[var(--paper-line)] pt-5">
        <button onClick={() => void everywhere()} disabled={busy} className="text-[0.82rem] font-semibold text-rose-600 underline underline-offset-2 hover:text-rose-700 disabled:opacity-60">
          Sign out of all devices
        </button>
      </div>
    </section>
  );
}
