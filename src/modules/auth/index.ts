/** Public API of the auth module — import from "@/modules/auth", never from its internals. */
export { AuthProvider } from "./components/auth-provider";
export { ProtectedRoute } from "./components/protected-route";
export { ForgotPasswordFlow } from "./components/forgot-password-flow";
export { AccountSecurity } from "./components/account-security";
export { useAuth, type LoginResult } from "./use-auth";
export { authSlice, selectAuthStatus, selectCurrentUser, selectIsAdmin, type AuthStatus } from "./auth.slice";
export { homeFor, safeNextPath } from "./auth.utils";
export { LOGIN_NOTICES, isLoginNotice, type LoginNotice } from "./auth.password";
export type { AuthResult, LoginRequest, PublicUser, Role, Tier } from "./types";
