import "server-only";
import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";

const SHOP_COOKIE = "cv_session";
const ADMIN_COOKIE = "cv_admin";
const MONTH = 60 * 60 * 24 * 30;

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 16) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("SESSION_SECRET (en az 16 karakter) tanımlanmalıdır.");
    }
    return new TextEncoder().encode("dev-only-insecure-secret-change-me");
  }
  return new TextEncoder().encode(s);
}

async function sign(payload: Record<string, unknown>, maxAge: number) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${maxAge}s`)
    .sign(secret());
}

async function verify(token: string | undefined) {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    return payload;
  } catch {
    return null;
  }
}

const baseCookie = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
};

/* ---------------- Esnaf oturumu ---------------- */

export async function createShopSession(shopId: string) {
  const token = await sign({ sid: shopId, r: "shop" }, MONTH);
  (await cookies()).set(SHOP_COOKIE, token, { ...baseCookie, maxAge: MONTH });
}

export async function destroyShopSession() {
  (await cookies()).delete(SHOP_COOKIE);
}

export async function getSessionShopId(): Promise<string | null> {
  const p = await verify((await cookies()).get(SHOP_COOKIE)?.value);
  return p && p.r === "shop" && typeof p.sid === "string" ? p.sid : null;
}

/* ---------------- Super admin oturumu ---------------- */

export async function createAdminSession() {
  const age = 60 * 60 * 8;
  const token = await sign({ r: "admin" }, age);
  (await cookies()).set(ADMIN_COOKIE, token, { ...baseCookie, maxAge: age });
}

export async function destroyAdminSession() {
  (await cookies()).delete(ADMIN_COOKIE);
}

export async function isAdminSession(): Promise<boolean> {
  const p = await verify((await cookies()).get(ADMIN_COOKIE)?.value);
  return !!p && p.r === "admin";
}
