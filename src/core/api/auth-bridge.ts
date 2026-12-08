/**
 * Inversion point between the HTTP layer (core) and the auth module.
 * `core` must never import from `modules`, so the auth module registers an implementation
 * of this interface when the store is created. In tests, register a fake.
 */
export type AuthBridge = {
  /** Current access token, or null when signed out. */
  getAccessToken(): string | null;
  /** Exchange the refresh token for a new pair. Must be single-flight. Resolves true when a fresh token is available. */
  refresh(): Promise<boolean>;
  /** Called when a request is still unauthorised after a refresh attempt — clear the session. */
  onAuthFailure(): void;
};

let bridge: AuthBridge | null = null;

export const registerAuthBridge = (next: AuthBridge | null): void => {
  bridge = next;
};
export const getAuthBridge = (): AuthBridge | null => bridge;
