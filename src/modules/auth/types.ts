/** Mirrors the server's auth DTOs (`modules/users/user.types.ts`, `modules/auth/auth.service.ts`). */
export type Role = "admin" | "user";
export type Tier = "free" | "plus" | "gold";

export type PublicUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
  /** null for admin accounts */
  tier: Tier | null;
  country: string | null;
  status: "active" | "disabled";
  avatarUrl: string | null;
  avatarThumbUrl: string | null;
  lastLoginAt: string | null;
  createdAt: string;
};

export type AuthResult = {
  user: PublicUser;
  accessToken: string;
  accessTokenExpiresAt: string;
  refreshToken: string;
  refreshTokenExpiresAt: string;
};

export type LoginRequest = {
  email: string;
  password: string;
  /** The login tab the person is on; the server rejects a mismatch with the same wording the site always showed. */
  role?: Role;
};
