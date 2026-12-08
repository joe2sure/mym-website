import type { Role } from "./types";

/** Only same-site relative paths may be used as a post-login destination (blocks open redirects like `//evil.com`). */
export function safeNextPath(next: string | null | undefined): string | null {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.includes("\\")) return null;
  return next;
}

export const homeFor = (role: Role): string => (role === "admin" ? "/admin" : "/dashboard");
