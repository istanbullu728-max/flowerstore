"use server";

import bcrypt from "bcryptjs";
import { db } from "@/lib/supabase";
import { getSessionShopId } from "@/lib/session";
import { SHOP_COLUMNS, type Shop, type ThemeId } from "@/lib/types";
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
    const { error } = await db().from("shops").update({ theme }).eq("id", id);
    if (error) throw error;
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
    const shop_name = input.shop_name.trim().replace(/\s+/g, " ");
    const phone = normalizePhone(input.phone);
    const logo = (input.logo_url ?? "").trim();

    if (shop_name.length < 2 || shop_name.length > 60) return { ok: false, error: "İşletme adı 2-60 karakter olmalı." };
    if (!phone) return { ok: false, error: "Geçerli bir WhatsApp telefonu girin." };
    if (logo && !isHttpUrl(logo)) return { ok: false, error: "Logo bağlantısı geçerli bir adres olmalı." };

    const { data: dup } = await db().from("shops").select("id").eq("phone", phone).neq("id", id).maybeSingle();
    if (dup) return { ok: false, error: "Bu telefon başka bir mağazada kullanılıyor." };

    const { data, error } = await db()
      .from("shops")
      .update({
        shop_name,
        phone,
        address: input.address.trim().slice(0, 300),
        working_hours: input.working_hours.trim().slice(0, 80),
        is_published: !!input.is_published,
        logo_url: logo || null,
      })
      .eq("id", id)
      .select(SHOP_COLUMNS)
      .single();
    if (error) throw error;
    return { ok: true, data: data as unknown as Shop };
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
    const path = `${id}/logo-${Date.now()}.${ext}`;
    const bytes = new Uint8Array(await file.arrayBuffer());

    const { error } = await db().storage.from("logos").upload(path, bytes, {
      contentType: file.type,
      upsert: true,
      cacheControl: "31536000",
    });
    if (error) {
      console.error(error);
      return { ok: false, error: "Logo yüklenemedi. (Supabase 'logos' bucket'ı oluşturuldu mu?) Bunun yerine bağlantı yapıştırabilirsiniz." };
    }
    const { data } = db().storage.from("logos").getPublicUrl(path);
    return { ok: true, data: { url: data.publicUrl } };
  } catch (e) {
    return fail(e);
  }
}

export async function changePin(input: { current: string; next: string }): Promise<Res> {
  try {
    const id = await requireShopId();
    if (!/^\d{4}$/.test(input.next)) return { ok: false, error: "Yeni PIN tam 4 rakam olmalı." };
    if (!hit(`pin:${id}`, 5, 10 * 60 * 1000)) return { ok: false, error: "Çok fazla deneme. Biraz sonra tekrar deneyin." };

    const { data } = await db().from("shops").select("pin_code").eq("id", id).single();
    if (!data || !(await bcrypt.compare(input.current, data.pin_code))) {
      return { ok: false, error: "Mevcut PIN hatalı." };
    }
    const { error } = await db().from("shops").update({ pin_code: await bcrypt.hash(input.next, 8) }).eq("id", id);
    if (error) throw error;
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}
