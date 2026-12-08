/** Mirrors the server's password policy (`passwordSchema`): 8–72 characters, at least one letter and one number. Gives instant feedback; the server remains the authority. */
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 72;

export function validateNewPassword(password: string): string | null {
  if (password.length < PASSWORD_MIN) return `Password must be at least ${PASSWORD_MIN} characters`;
  if (password.length > PASSWORD_MAX) return `Password must be at most ${PASSWORD_MAX} characters`;
  if (!/[A-Za-z]/.test(password)) return "Password must contain a letter";
  if (!/\d/.test(password)) return "Password must contain a number";
  return null;
}

/** Keeps only digits, max 6 — what the emailed reset code looks like. */
export const normalizeResetCode = (raw: string): string => raw.replace(/\D/g, "").slice(0, 6);

/** The server won't send another code inside this window (OTP_RESEND_COOLDOWN_SECONDS, default 60), so the UI waits as well. */
export const RESEND_COOLDOWN_SECONDS = 60;

export const LOGIN_NOTICES = {
  "password-updated": "Password updated. Sign in with your new password.",
  "password-changed": "Password changed. Please sign in again.",
  "signed-out-everywhere": "You've been signed out of all devices.",
} as const;
export type LoginNotice = keyof typeof LOGIN_NOTICES;
export const isLoginNotice = (v: string | null): v is LoginNotice => v !== null && v in LOGIN_NOTICES;
