"use client";

import Link from "next/link";
import { ForgotPasswordFlow } from "@/modules/auth";

export default function ForgotPasswordPage() {
  return (
    <div className="grain flex min-h-screen items-center justify-center bg-[var(--ink)] px-6 py-16">
      <div className="w-full max-w-md">
        <Link href="/" className="mb-8 flex items-center justify-center gap-2">
          <svg viewBox="0 0 24 24" fill="none" className="h-6 w-6" aria-hidden>
            <path
              d="M12 2c0 4-4 5.5-4 10a4 4 0 0 0 8 0c0-1.4-.7-2.4-1.3-3.3-.4.9-1 1.4-1.5 1.4-.7 0-1-.6-.7-1.4C13.2 7.2 14 5.6 12 2Z"
              fill="var(--flame)"
            />
          </svg>
          <span className="font-display text-lg text-[var(--paper-text)]">Meet Your Match</span>
        </Link>
        <div className="rounded-2xl border border-white/10 bg-white/5 p-8">
          <ForgotPasswordFlow />
        </div>
      </div>
    </div>
  );
}
