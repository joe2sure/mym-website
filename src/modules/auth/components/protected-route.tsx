"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import type { LoginNotice } from "../auth.password";
import { takeSignOutNotice } from "../sign-out-notice";
import { homeFor } from "../auth.utils";
import { useAuth } from "../use-auth";
import type { Role } from "../types";

export function ProtectedRoute({ allow, children }: { allow: Role[]; children: ReactNode }) {
  const { user, status } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  const role = user?.role;
  const permitted = role !== undefined && allow.includes(role);

  // A person who just signed out goes to a clean /login; anyone else is sent back to where they were headed afterwards.
  const lastStatus = useRef(status);
  const cameFromSession = useRef(false);
  const signOutNotice = useRef<LoginNotice | null>(null);

  useEffect(() => {
    if (lastStatus.current !== status) {
      cameFromSession.current = lastStatus.current === "authenticated";
      signOutNotice.current = cameFromSession.current ? takeSignOutNotice() : null;
      lastStatus.current = status;
    }
    if (status === "hydrating") return;
    if (!role) {
      router.replace(
        cameFromSession.current
          ? signOutNotice.current ? `/login?notice=${signOutNotice.current}` : "/login"
          : `/login?next=${encodeURIComponent(pathname)}`,
      );
      return;
    }
    if (!permitted) router.replace(homeFor(role));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `allow` is an inline array; `permitted` already captures it
  }, [status, role, permitted, router, pathname]);

  if (status !== "authenticated" || !permitted) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--paper)]">
        <p className="font-mono text-[0.7rem] uppercase tracking-widest text-[var(--muted-on-paper)]">Loading…</p>
      </div>
    );
  }

  return <>{children}</>;
}
