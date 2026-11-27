"use server";

import bcrypt from "bcryptjs";
import { getStore } from "@/lib/store";
import { getSessionShopId } from "@/lib/session";
import type { Shop, ThemeId } from "@/lib/types";
import { isThemeId } from "@/lib/themes";
import { hit } from "@/lib/ratelimit";
import { isHttpUrl, normalizePhone } from "@/lib/utils";

type Res<T = undefined> = ({ ok: true } & (T extends undefined ? object : { data: T })) | { ok: false; error: string };

async function requireShopId() {
  const id = await getSessionShopId();
  if (!id) throw new Error("UNAUTH");
  return id;
}

function fail(e: unknown): { ok: false; error: string } {
  if (e instanceof Error && e.message === "UNAUTH") {
    return { ok: false, error: "Oturum süreniz doldu. Lütfen tekrar giriş yapın." };
  }
  console.error(e);
  return { ok: false, error: "Beklenmeyen bir hata oluştu." };
}

export async function updateTheme(theme: ThemeId): Promise<Res> {
  try {
    const id = await requireShopId();
    if (!isThemeId(theme)) return { ok: false, error: "Geçersiz tema." };
    await getStore().updateShop(id, { theme });
    return { ok: true };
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
    const id = await requireShopId();
    const store = getStore();
    const shop_name = input.shop_name.trim().replace(/\s+/g, " ");
    const phone = normalizePhone(input.phone);
    const logo = (input.logo_url ?? "").trim();

    if (shop_name.length < 2 || shop_name.length > 60) return { ok: false, error: "İşletme adı 2-60 karakter olmalı." };
    if (!phone) return { ok: false, error: "Geçerli bir WhatsApp telefonu girin." };
    if (logo && !isHttpUrl(logo) && !logo.startsWith("/api/uploads/")) {
      return { ok: false, error: "Logo bağlantısı geçerli bir adres olmalı." };
    }
    if (await store.phoneTaken(phone, id)) return { ok: false, error: "Bu telefon başka bir mağazada kullanılıyor." };

    const data = await store.updateShop(id, {
      shop_name,
      phone,
      address: input.address.trim().slice(0, 300),
      working_hours: input.working_hours.trim().slice(0, 80),
      is_published: !!input.is_published,
      logo_url: logo || null,
    });
    if (!data) return { ok: false, error: "Mağaza bulunamadı." };
    return { ok: true, data };
  } catch (e) {
    return fail(e);
  }
}

const ALLOWED_LOGO = ["image/png", "image/jpeg", "image/webp", "image/gif", "image/svg+xml"];

export async function uploadLogo(formData: FormData): Promise<Res<{ url: string }>> {
  try {
    const id = await requireShopId();
    const file = formData.get("file");
    if (!(file instanceof File) || file.size === 0) return { ok: false, error: "Dosya seçilmedi." };
    if (!ALLOWED_LOGO.includes(file.type)) return { ok: false, error: "Sadece PNG, JPG, WEBP, GIF veya SVG yükleyin." };
    if (file.size > 2 * 1024 * 1024) return { ok: false, error: "Logo en fazla 2 MB olabilir." };

    const ext = file.type === "image/svg+xml" ? "svg" : file.type.split("/")[1].replace("jpeg", "jpg");
    const bytes = new Uint8Array(await file.arrayBuffer());

    try {
      const url = await getStore().saveLogo(id, `logo-${Date.now()}.${ext}`, bytes, file.type);
      return { ok: true, data: { url } };
    } catch (err) {
      console.error(err);
      return { ok: false, error: "Logo yüklenemedi. Bunun yerine logo bağlantısı (URL) yapıştırabilirsiniz." };
    }
  } catch (e) {
    return fail(e);
  }
}

export async function changePin(input: { current: string; next: string }): Promise<Res> {
  try {
    const id = await requireShopId();
    if (!/^\d{4}$/.test(input.next)) return { ok: false, error: "Yeni PIN tam 4 rakam olmalı." };
    if (!hit(`pin:${id}`, 5, 10 * 60 * 1000)) return { ok: false, error: "Çok fazla deneme. Biraz sonra tekrar deneyin." };

    const store = getStore();
    const hash = await store.getPinHash(id);
    if (!hash || !(await bcrypt.compare(input.current, hash))) {
      return { ok: false, error: "Mevcut PIN hatalı." };
    }
    await store.updateShop(id, { pin_code: await bcrypt.hash(input.next, 8) });
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}
