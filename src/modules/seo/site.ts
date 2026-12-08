import { env } from "@/core/config/env";

/** Single source of truth for everything search engines and social platforms see. */
export const SITE = {
  name: "Meet Your Match",
  title: "Meet Your Match — Matchmaking, made honest",
  titleTemplate: "%s | Meet Your Match",
  /** Keep between ~70 and 160 characters: longer descriptions are truncated in search results. */
  description:
    "Meet Your Match is a compatibility-first matchmaking app: verified people, fewer dead-end chats, and a clear path from first message to first date.",
  socialDescription: "A compatibility engine built on real signal, not endless swiping. Verified people, honest matches, real dates.",
  keywords: ["matchmaking app", "compatibility dating", "verified dating app", "meaningful relationships", "Meet Your Match"],
  language: "en",
  themeColor: "#14121a",
  backgroundColor: "#fbf6ef",
} as const;

/** Paths that must never appear in search results (also sent as `X-Robots-Tag` by next.config.ts). */
export const NOINDEX_PATHS = ["/admin", "/dashboard", "/login", "/forgot-password"] as const;
/** Subset that is also blocked from crawling: nothing public links there, and there is nothing to learn from them. */
export const DISALLOWED_PATHS = ["/admin", "/dashboard"] as const;

export const absoluteUrl = (path = "/"): string => new URL(path, `${env.siteUrl}/`).toString();
