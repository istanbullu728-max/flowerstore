import "server-only";
import { cookies } from "next/headers";

/**
 * Oturum jetonları Supabase (veritabanı) tarafından üretilir ve doğrulanır.
 * Tarayıcıda sadece httpOnly çerez olarak saklanır; veritabanında yalnızca SHA-256 özeti tutulur.
 */

const SHOP_COOKIE = "cv_session";
const ADMIN_COOKIE = "cv_admin";
const SHOP_AGE = 60 * 60 * 24 * 30; // 30 gün
const ADMIN_AGE = 60 * 60 * 8; // 8 saat

const base = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
};

export async function setShopToken(token: string) {
  (await cookies()).set(SHOP_COOKIE, token, { ...base, maxAge: SHOP_AGE });
}
export async function getShopToken(): Promise<string | null> {
  return (await cookies()).get(SHOP_COOKIE)?.value || null;
}
export async function clearShopToken() {
  (await cookies()).delete(SHOP_COOKIE);
}

export async function setAdminToken(token: string) {
  (await cookies()).set(ADMIN_COOKIE, token, { ...base, maxAge: ADMIN_AGE });
}
export async function getAdminToken(): Promise<string | null> {
  return (await cookies()).get(ADMIN_COOKIE)?.value || null;
}
export async function clearAdminToken() {
  (await cookies()).delete(ADMIN_COOKIE);
}
