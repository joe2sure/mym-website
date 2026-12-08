import { api } from "@/core/api/api";
import { registerAuthBridge, type AuthBridge } from "@/core/api/auth-bridge";
import { isApiError } from "@/core/api/errors";
import { singleFlight } from "@/core/lib/single-flight";
import type { AppStore } from "@/store/store";
import { authApi } from "./auth.api";
import { sessionEnded, sessionStarted } from "./auth.slice";
import { clearAccessToken, clearTokens, getAccessToken, getRefreshToken, REFRESH_TOKEN_KEY, setTokens } from "./token-storage";

type Dispatchable = Pick<AppStore, "dispatch">;

/** Ends the local session and forgets everything cached for the previous user. */
export function endSession(store: Dispatchable): void {
  clearTokens();
  store.dispatch(sessionEnded());
  store.dispatch(api.util.resetApiState());
}

// Shared across bridge instances on purpose: React StrictMode (dev) mounts effects twice, and two concurrent
// refreshes with one single-use token would look like token theft to the server.
let activeStore: Dispatchable | null = null;
/** true when the last refresh failed for a reason that does not prove the session is over (offline, 5xx). */
let transientFailure = false;

const attempt = async (refreshToken: string): Promise<"ok" | "rejected" | "unavailable"> => {
  try {
    const store = activeStore!;
    const data = await store.dispatch(authApi.endpoints.refresh.initiate({ refreshToken })).unwrap();
    // Applied here as well as in the endpoint's onQueryStarted so the replayed request is guaranteed to see the new token.
    setTokens(data);
    store.dispatch(sessionStarted(data.user));
    return "ok";
  } catch (e) {
    return isApiError(e) && e.status >= 400 && e.status < 500 ? "rejected" : "unavailable";
  }
};

const refreshSession = singleFlight(async () => {
  const used = getRefreshToken();
  if (!used || !activeStore) return false;
  transientFailure = false;

  let outcome = await attempt(used);
  if (outcome === "rejected") {
    const latest = getRefreshToken();
    if (latest && latest !== used) outcome = await attempt(latest); // another tab rotated it first
  }
  if (outcome === "unavailable") transientFailure = true;
  return outcome === "ok";
});

/**
 * Builds the bridge the HTTP layer uses for bearer tokens and refresh.
 * Refresh tokens are single-use, so refresh is single-flight, and a "reuse" rejection caused by another tab
 * rotating the token a moment earlier is retried once with that tab's newer token.
 */
export function createAuthBridge(store: Dispatchable): AuthBridge {
  activeStore = store;
  return {
    getAccessToken,
    refresh: refreshSession,
    onAuthFailure() {
      if (transientFailure) {
        // Server unreachable: keep the refresh token so the next load can retry; just drop the dead access token.
        clearAccessToken();
        return;
      }
      endSession(store);
    },
  };
}

/**
 * Client-side start-up for auth. Call once from a mounted component; returns a cleanup function.
 *  1. registers the bridge so every request carries the token
 *  2. restores the session from the stored refresh token
 *  3. mirrors a sign-out made in another tab
 */
export function startAuth(store: Dispatchable): () => void {
  const bridge = createAuthBridge(store);
  registerAuthBridge(bridge);

  void (async () => {
    if (!getRefreshToken()) {
      store.dispatch(sessionEnded());
      return;
    }
    const restored = await bridge.refresh();
    if (!restored) {
      // Rejected → the session is truly gone. Unreachable server → keep the token, show signed-out for now.
      bridge.onAuthFailure();
      store.dispatch(sessionEnded());
    }
  })();

  const onStorage = (e: StorageEvent) => {
    if (e.key === REFRESH_TOKEN_KEY && e.newValue === null) endSession(store);
  };
  if (typeof window !== "undefined") window.addEventListener("storage", onStorage);

  return () => {
    if (typeof window !== "undefined") window.removeEventListener("storage", onStorage);
    registerAuthBridge(null);
  };
}
