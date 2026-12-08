"use client";

import { AccountSecurity } from "@/modules/auth";

export default function AdminAccountPage() {
  return (
    <div>
      <p className="section-label mb-2 text-[var(--flame-dim)]">Admin</p>
      <h1 className="font-display text-3xl text-[var(--ink-text)]">Account</h1>
      <div className="mt-6 max-w-xl">
        <AccountSecurity />
      </div>
    </div>
  );
}
