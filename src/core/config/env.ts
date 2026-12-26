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

const DEFAULT_SITE_URL = "http://localhost:3000";

function readSiteUrl(): string {
  const raw = (process.env.NEXT_PUBLIC_SITE_URL ?? "").trim() || DEFAULT_SITE_URL;
  try {
    new URL(raw);
  } catch {
    throw new Error(`NEXT_PUBLIC_SITE_URL must be an absolute URL (e.g. https://www.example.com); received "${raw}".`);
  }
  const url = raw.replace(/\/+$/, "");
  if (process.env.NODE_ENV === "production" && typeof window === "undefined" && url === DEFAULT_SITE_URL) {
    console.warn("[seo] NEXT_PUBLIC_SITE_URL is not set: canonical URLs, the sitemap and social previews will point at localhost.");
  }
  return url;
}

export const env = {
  /** Public origin of this website (no trailing slash). Used for canonical URLs, sitemap, robots and social previews. */
  siteUrl: readSiteUrl(),
  /** Optional Google Search Console verification token. */
  googleSiteVerification: (process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION ?? "").trim() || undefined,
  /** Base URL of the Meet Your Match API, including the version prefix. No trailing slash. */
  apiBaseUrl: readApiBaseUrl(),
  isProd: process.env.NODE_ENV === "production",
  /**
   * The mobile app's links. All optional. The signing values are only read on the server, by the two
   * /.well-known files that let phones open invite links in the app.
   */
  app: {
    storeUrlAndroid: (process.env.NEXT_PUBLIC_STORE_URL_ANDROID ?? "").trim(),
    storeUrlIos: (process.env.NEXT_PUBLIC_STORE_URL_IOS ?? "").trim(),
    androidPackageName: (process.env.ANDROID_PACKAGE_NAME ?? "").trim() || "com.meetsyourmatch.app",
    androidCertFingerprints: (process.env.ANDROID_SHA256_CERT_FINGERPRINTS ?? "").trim(),
    appleTeamId: (process.env.APPLE_TEAM_ID ?? "").trim(),
    appleBundleId: (process.env.APPLE_BUNDLE_ID ?? "").trim() || "com.meetsyourmatch.app",
  },
} as const;
