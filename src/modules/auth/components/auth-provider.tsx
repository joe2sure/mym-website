"use client";

import { useEffect, type ReactNode } from "react";
import { useAppStore } from "@/store/hooks";
import { startAuth } from "../auth.bootstrap";

/** Mount once near the root (inside StoreProvider): registers the token bridge and restores the session. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const store = useAppStore();
  useEffect(() => startAuth(store), [store]);
  return <>{children}</>;
}
