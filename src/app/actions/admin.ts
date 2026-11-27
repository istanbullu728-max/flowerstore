"use server";

import { timingSafeEqual } from "node:crypto";
import bcrypt from "bcryptjs";
import { getStore } from "@/lib/store";
import { createAdminSession, destroyAdminSession, isAdminSession } from "@/lib/session";
import { adminPassword } from "@/lib/admin-config";
import { clientIp, hit } from "@/lib/ratelimit";
import type { ShopStatus } from "@/lib/types";

type Res = { ok: true } | { ok: false; error: string };

async function requireAdmin() {
  if (!(await isAdminSession())) throw new Error("UNAUTH");
}

function fail(e: unknown): Res {
  if (e instanceof Error && e.message === "UNAUTH") return { ok: false, error: "Yetkisiz işlem." };
  console.error(e);
  return { ok: false, error: "Beklenmeyen bir hata oluştu." };
}

export async function adminLogin(password: string): Promise<Res> {
  const expected = adminPassword();
  if (!expected) return { ok: false, error: "SUPER_ADMIN_PASSWORD .env.local dosyasında tanımlı değil." };

  const ip = await clientIp();
  if (!hit(`admin:${ip}`, 5, 10 * 60 * 1000)) return { ok: false, error: "Çok fazla deneme. 10 dakika bekleyin." };

  const a = Buffer.from(password ?? "");
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return { ok: false, error: "Şifre hatalı." };

  await createAdminSession();
  return { ok: true };
}

export async function adminLogout() {
  await destroyAdminSession();
}

export async function adminSetStatus(shopId: string, status: ShopStatus): Promise<Res> {
  try {
    await requireAdmin();
    if (!["trial", "active", "expired"].includes(status)) return { ok: false, error: "Geçersiz durum." };
    await getStore().updateShop(shopId, { status });
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

/** Deneme süresini bugünden (veya hâlâ süresi varsa bitiş tarihinden) itibaren uzatır ve durumu 'trial' yapar. */
export async function adminExtendTrial(shopId: string, days: number): Promise<Res> {
  try {
    await requireAdmin();
    const d = Math.min(365, Math.max(1, Math.floor(days)));
    const store = getStore();
    const shop = await store.getShopById(shopId);
    if (!shop) return { ok: false, error: "Mağaza bulunamadı." };
    const base = Math.max(Date.now(), new Date(shop.trial_ends_at).getTime());
    await store.updateShop(shopId, { trial_ends_at: new Date(base + d * 86_400_000).toISOString(), status: "trial" });
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function adminSetPublished(shopId: string, published: boolean): Promise<Res> {
  try {
    await requireAdmin();
    await getStore().updateShop(shopId, { is_published: published });
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function adminDeleteShop(shopId: string): Promise<Res> {
  try {
    await requireAdmin();
    await getStore().deleteShop(shopId);
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function adminResetPin(shopId: string, pin: string): Promise<Res> {
  try {
    await requireAdmin();
    if (!/^\d{4}$/.test(pin)) return { ok: false, error: "PIN 4 rakam olmalı." };
    await getStore().updateShop(shopId, { pin_code: await bcrypt.hash(pin, 8) });
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}
