"use server";

import * as db from "@/lib/db";
import { clearAdminToken, getAdminToken, setAdminToken } from "@/lib/session";
import { clientIp, hit } from "@/lib/ratelimit";
import type { ShopStatus } from "@/lib/types";

type Res = { ok: true } | { ok: false; error: string };

async function requireToken() {
  const token = await getAdminToken();
  if (!token) throw new Error("UNAUTH");
  return token;
}

function fail(e: unknown): Res {
  if (e instanceof Error && e.message === "UNAUTH") return { ok: false, error: "Yetkisiz işlem." };
  return { ok: false, error: db.explain(e) };
}

function toRes(r: db.DbResult): Res {
  return r.ok ? { ok: true } : { ok: false, error: r.error === "unauthorized" ? "Yetkisiz işlem." : db.codeText(r.error) };
}

export async function adminLogin(password: string): Promise<Res> {
  try {
    const ip = await clientIp();
    if (!hit(`admin:${ip}`, 10, 10 * 60 * 1000)) return { ok: false, error: "Çok fazla deneme. 10 dakika bekleyin." };

    const res = await db.adminLogin(password ?? "");
    if (!res.ok) return { ok: false, error: res.error === "invalid" ? "Şifre hatalı." : db.codeText(res.error) };
    await setAdminToken(res.token);
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function adminLogout() {
  try {
    const token = await getAdminToken();
    if (token) await db.adminLogout(token);
  } catch (e) {
    console.error("[adminLogout]", e);
  }
  await clearAdminToken();
}

export async function adminSetStatus(shopId: string, status: ShopStatus): Promise<Res> {
  try {
    const token = await requireToken();
    if (!["trial", "active", "expired"].includes(status)) return { ok: false, error: "Geçersiz durum." };
    return toRes(await db.adminSetStatus(token, shopId, status));
  } catch (e) {
    return fail(e);
  }
}

/** Deneme süresini bugünden (veya hâlâ süresi varsa bitiş tarihinden) itibaren uzatır ve durumu 'trial' yapar. */
export async function adminExtendTrial(shopId: string, days: number): Promise<Res> {
  try {
    const token = await requireToken();
    const d = Math.min(365, Math.max(1, Math.floor(days)));
    return toRes(await db.adminExtendTrial(token, shopId, d));
  } catch (e) {
    return fail(e);
  }
}

export async function adminSetPublished(shopId: string, published: boolean): Promise<Res> {
  try {
    const token = await requireToken();
    return toRes(await db.adminSetPublished(token, shopId, published));
  } catch (e) {
    return fail(e);
  }
}

export async function adminDeleteShop(shopId: string): Promise<Res> {
  try {
    const token = await requireToken();
    return toRes(await db.adminDeleteShop(token, shopId));
  } catch (e) {
    return fail(e);
  }
}

export async function adminResetPin(shopId: string, pin: string): Promise<Res> {
  try {
    const token = await requireToken();
    if (!/^\d{4}$/.test(pin)) return { ok: false, error: "PIN 4 rakam olmalı." };
    return toRes(await db.adminResetPin(token, shopId, pin));
  } catch (e) {
    return fail(e);
  }
}
