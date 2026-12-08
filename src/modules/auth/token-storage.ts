/**
 * Where the tokens live (decided with the API's guidance for a cross-site SPA):
 *  - access token  → memory only (15 min; never written to disk, invisible to Redux devtools)
 *  - refresh token → localStorage (30 days, single-use, rotated on every refresh)
 * Kept outside Redux on purpose: secrets don't belong in serialisable, inspectable state.
 */
export const REFRESH_TOKEN_KEY = "mym_refresh_v1";

let accessToken: string | null = null;

function storage(): Storage | null {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null; // blocked storage (private mode / policies)
  }
}

export const getAccessToken = (): string | null => accessToken;

export function getRefreshToken(): string | null {
  try {
    return storage()?.getItem(REFRESH_TOKEN_KEY) ?? null;
  } catch {
    return null;
  }
}

export function setTokens(tokens: { accessToken: string; refreshToken: string }): void {
  accessToken = tokens.accessToken;
  try {
    storage()?.setItem(REFRESH_TOKEN_KEY, tokens.refreshToken);
  } catch {
    // Storage full/blocked: the session still works until the tab closes.
  }
}

export function clearTokens(): void {
  accessToken = null;
  try {
    storage()?.removeItem(REFRESH_TOKEN_KEY);
  } catch {
    /* ignore */
  }
}

/** Drops only the in-memory token (used when a refresh failed for a reason that doesn't prove the session is dead). */
export function clearAccessToken(): void {
  accessToken = null;
}
