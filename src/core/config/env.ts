/**
 * Single, validated source of runtime configuration.
 * NOTE: Next.js only inlines `process.env.NEXT_PUBLIC_*` when accessed with a literal key,
 * so every variable is read explicitly below (never via dynamic lookup).
 */
const DEFAULT_API_BASE_URL = "http://localhost:4000/api/v1";

function readApiBaseUrl(): string {
  const raw = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "").trim() || DEFAULT_API_BASE_URL;
  try {
    // Throws on anything that is not an absolute URL.
    new URL(raw);
  } catch {
    throw new Error(
      `NEXT_PUBLIC_API_BASE_URL must be an absolute URL (e.g. ${DEFAULT_API_BASE_URL}); received "${raw}".`,
    );
  }
  return raw.replace(/\/+$/, "");
}

export const env = {
  /** Base URL of the Meet Your Match API, including the version prefix. No trailing slash. */
  apiBaseUrl: readApiBaseUrl(),
  isProd: process.env.NODE_ENV === "production",
} as const;
