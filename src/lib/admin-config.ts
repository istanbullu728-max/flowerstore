import "server-only";

/** Geliştirme modunda şifre tanımlı değilse bu varsayılan kullanılır (üretimde ASLA). */
export const DEV_ADMIN_PASSWORD = "admin1234";

export function adminPassword(): string | null {
  if (process.env.SUPER_ADMIN_PASSWORD) return process.env.SUPER_ADMIN_PASSWORD;
  return process.env.NODE_ENV !== "production" ? DEV_ADMIN_PASSWORD : null;
}

export function usingDevAdminPassword(): boolean {
  return !process.env.SUPER_ADMIN_PASSWORD && process.env.NODE_ENV !== "production";
}
