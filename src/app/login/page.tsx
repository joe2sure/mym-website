"use client";

import { Suspense, useEffect, useState, FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { LOGIN_NOTICES, homeFor, isLoginNotice, safeNextPath, useAuth, type Role } from "@/modules/auth";

function LoginForm() {
  const { login, status, user } = useAuth();
  const router = useRouter();
  const params = useSearchParams();

  const [role, setRole] = useState<Role>("user");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const noticeParam = params.get("notice");
  const notice = isLoginNotice(noticeParam) ? LOGIN_NOTICES[noticeParam] : null;

  // One place decides where a signed-in person goes — after a fresh login, and when an existing session is restored.
  useEffect(() => {
    if (status !== "authenticated" || !user) return;
    const next = safeNextPath(params.get("next"));
    router.replace(next && (user.role === "admin" || !next.startsWith("/admin")) ? next : homeFor(user.role));
  }, [status, user, params, router]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const result = await login({ email, password, role });
    setSubmitting(false);
    if (!result.ok) setError(result.error);
  }

  return (
    <div className="grain flex min-h-screen items-center justify-center bg-[var(--ink)] px-6 py-16">
      <div className="w-full max-w-md">
        <Link href="/" className="mb-8 flex items-center justify-center gap-2">
          <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
            <path
              d="M12 2c0 4-4 5.5-4 10a4 4 0 0 0 8 0c0-1.4-.7-2.4-1.3-3.3-.4.9-1 1.4-1.5 1.4-.7 0-1-.6-.7-1.4C13.2 7.2 14 5.6 12 2Z"
              fill="var(--flame)"
            />
          </svg>
          <span className="font-display text-lg text-[var(--paper-text)]">Meet Your Match</span>
        </Link>

        <div className="rounded-2xl border border-white/10 bg-white/5 p-8">
          <p className="section-label mb-2 text-[var(--ember)]">Sign in</p>
          <h1 className="font-display text-2xl text-[var(--paper-text)]">
            {role === "admin" ? "Admin console" : "Welcome back"}
          </h1>

          <div className="mt-6 flex rounded-full border border-white/10 bg-black/20 p-1">
            {(["user", "admin"] as Role[]).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => {
                  setRole(r);
                  setError(null);
                }}
                className={`flex-1 rounded-full py-2 text-sm font-semibold transition-colors ${
                  role === r
                    ? "bg-[var(--flame)] text-white"
                    : "text-[var(--muted-on-ink)] hover:text-[var(--paper-text)]"
                }`}
              >
                {r === "user" ? "User" : "Admin"}
              </button>
            ))}
          </div>

          {notice && (
            <p role="status" className="mt-6 rounded-lg border border-emerald-400/30 bg-emerald-400/10 px-3 py-2 text-[0.8rem] text-emerald-300">
              {notice}
            </p>
          )}

          <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="font-mono text-[0.68rem] uppercase tracking-widest text-[var(--muted-on-ink)]">
                Email
              </span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@email.com"
                className="rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm text-[var(--paper-text)] placeholder:text-white/30 focus:border-[var(--flame)] focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-mono text-[0.68rem] uppercase tracking-widest text-[var(--muted-on-ink)]">
                Password
              </span>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm text-[var(--paper-text)] placeholder:text-white/30 focus:border-[var(--flame)] focus:outline-none"
              />
            </label>

            <Link href="/forgot-password" className="-mt-2 self-end text-[0.78rem] text-[var(--muted-on-ink)] underline underline-offset-2 hover:text-[var(--paper-text)]">
              Forgot password?
            </Link>

            {error && (
              <p className="rounded-lg border border-[var(--flame)]/30 bg-[var(--flame)]/10 px-3 py-2 text-[0.8rem] text-[var(--flame)]">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="mt-1 rounded-full bg-[var(--flame)] px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-[var(--flame-dim)] disabled:opacity-60"
            >
              {submitting ? "Signing in…" : "Sign in"}
            </button>
          </form>

        </div>

      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}
