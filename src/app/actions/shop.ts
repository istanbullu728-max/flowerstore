"use server";

import * as db from "@/lib/db";
import { getShopToken } from "@/lib/session";
import type { Shop, ThemeId } from "@/lib/types";
import { isThemeId } from "@/lib/themes";
import { hit } from "@/lib/ratelimit";
import { isHttpUrl, normalizePhone } from "@/lib/utils";

type Res<T = undefined> = ({ ok: true } & (T extends undefined ? object : { data: T })) | { ok: false; error: string };

async function requireToken() {
  const token = await getShopToken();
  if (!token) throw new Error("UNAUTH");
  return token;
}

function fail(e: unknown): { ok: false; error: string } {
  if (e instanceof Error && e.message === "UNAUTH") {
    return { ok: false, error: db.codeText("unauthorized") };
  }
  return { ok: false, error: db.explain(e) };
}

export async function updateTheme(theme: ThemeId): Promise<Res> {
  try {
    const token = await requireToken();
    if (!isThemeId(theme)) return { ok: false, error: "Geçersiz tema." };
    const res = await db.updateTheme(token, theme);
    return res.ok ? { ok: true } : { ok: false, error: db.codeText(res.error) };
  } catch (e) {
    return fail(e);
  }
}

export async function updateSettings(input: {
  shop_name: string;
  phone: string;
  address: string;
  working_hours: string;
  is_published: boolean;
  logo_url: string | null;
}): Promise<Res<Shop>> {
  try {
    const token = await requireToken();
    const shop_name = input.shop_name.trim().replace(/\s+/g, " ");
    const phone = normalizePhone(input.phone);
    const logo = (input.logo_url ?? "").trim();

    if (shop_name.length < 2 || shop_name.length > 60) return { ok: false, error: "İşletme adı 2-60 karakter olmalı." };
    if (!phone) return { ok: false, error: "Geçerli bir WhatsApp telefonu girin." };
    if (logo && !isHttpUrl(logo)) return { ok: false, error: "Logo bağlantısı geçerli bir adres olmalı." };

    const res = await db.updateSettings(token, {
      name: shop_name,
      phone,
      address: input.address.trim().slice(0, 300),
      hours: input.working_hours.trim().slice(0, 80),
      published: !!input.is_published,
      logo,
    });
    if (!res.ok) return { ok: false, error: db.codeText(res.error) };
    return { ok: true, data: res.shop };
  } catch (e) {
    return fail(e);
  }
}

const ALLOWED_LOGO = ["image/png", "image/jpeg", "image/webp", "image/gif", "image/svg+xml"];

/** Logoyu Supabase Storage'daki "logos" (public) bucket'ına yükler → herkese açık URL döner. */
export async function uploadLogo(formData: FormData): Promise<Res<{ url: string }>> {
  try {
    const token = await requireToken();
    const file = formData.get("file");
    if (!(file instanceof File) || file.size === 0) return { ok: false, error: "Dosya seçilmedi." };
    if (!ALLOWED_LOGO.includes(file.type)) return { ok: false, error: "Sadece PNG, JPG, WEBP, GIF veya SVG yükleyin." };
    if (file.size > 2 * 1024 * 1024) return { ok: false, error: "Logo en fazla 2 MB olabilir." };

    const shopId = await db.whoami(token);
    if (!shopId) return { ok: false, error: db.codeText("unauthorized") };
    if (!hit(`logo:${shopId}`, 20, 60 * 60 * 1000)) {
      return { ok: false, error: "Çok fazla yükleme yaptınız. Biraz sonra tekrar deneyin." };
    }

    const ext = file.type === "image/svg+xml" ? "svg" : file.type.split("/")[1].replace("jpeg", "jpg");
    try {
      const url = await db.uploadLogoFile(shopId, file, ext);
      return { ok: true, data: { url } };
    } catch (err) {
      console.error("[uploadLogo]", err);
      const msg = err instanceof Error ? err.message : "";
      const hint = /bucket not found/i.test(msg)
        ? "Supabase'de 'logos' bucket'ı yok: supabase/schema.sql dosyasını SQL Editor'de çalıştırın."
        : /row-level security|not allowed|policy/i.test(msg)
          ? "Logo yükleme izni yok: supabase/schema.sql dosyasındaki storage politikalarını çalıştırın."
          : "Logo yüklenemedi. Bunun yerine logo bağlantısı (URL) yapıştırabilirsiniz.";
      return { ok: false, error: hint };
    }
  } catch (e) {
    return fail(e);
  }
}

export async function changePin(input: { current: string; next: string }): Promise<Res> {
  try {
    const token = await requireToken();
    if (!/^\d{4}$/.test(input.next)) return { ok: false, error: "Yeni PIN tam 4 rakam olmalı." };
    const res = await db.changePin(token, input.current, input.next);
    return res.ok ? { ok: true } : { ok: false, error: db.codeText(res.error) };
  } catch (e) {
    return fail(e);
  }
}
