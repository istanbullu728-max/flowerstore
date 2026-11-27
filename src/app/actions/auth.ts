"use server";

import bcrypt from "bcryptjs";
import { getStore } from "@/lib/store";
import { createShopSession, destroyShopSession } from "@/lib/session";
import { clearHits, clientIp, hit } from "@/lib/ratelimit";
import { RESERVED_SLUGS, normalizePhone, slugify } from "@/lib/utils";

type Result = { ok: true } | { ok: false; error: string };

async function uniqueSlug(name: string): Promise<string> {
  let base = slugify(name);
  if (RESERVED_SLUGS.has(base)) base = `${base}-cicek`;
  const taken = await getStore().takenSlugs(base);
  if (!taken.has(base)) return base;
  for (let i = 2; i < 500; i++) {
    const c = `${base}-${i}`;
    if (!taken.has(c)) return c;
  }
  return `${base}-${Math.random().toString(36).slice(2, 6)}`;
}

export async function registerShop(input: {
  shopName: string;
  phone: string;
  pin: string;
}): Promise<Result> {
  try {
    const shopName = (input.shopName ?? "").trim().replace(/\s+/g, " ");
    const phone = normalizePhone(input.phone ?? "");
    const pin = (input.pin ?? "").trim();

    if (shopName.length < 2 || shopName.length > 60) {
      return { ok: false, error: "Mağaza adı 2-60 karakter olmalı." };
    }
    if (!phone) {
      return { ok: false, error: "Geçerli bir cep telefonu girin (örn: 0555 123 45 67)." };
    }
    if (!/^\d{4}$/.test(pin)) {
      return { ok: false, error: "PIN tam 4 rakam olmalı." };
    }

    const ip = await clientIp();
    if (!hit(`reg:${ip}`, 20, 60 * 60 * 1000)) {
      return { ok: false, error: "Çok fazla deneme yaptınız. Lütfen biraz sonra tekrar deneyin." };
    }

    const store = getStore();
    if (await store.phoneTaken(phone)) {
      return { ok: false, error: "Bu telefonla zaten bir mağaza var. 'Zaten Mağazam Var' sekmesinden giriş yapın." };
    }

    const pin_code = await bcrypt.hash(pin, 8);

    for (let attempt = 0; attempt < 3; attempt++) {
      const slug = await uniqueSlug(shopName);
      const res = await store.createShop({
        slug,
        shop_name: shopName,
        phone,
        pin_code,
        trial_ends_at: new Date(Date.now() + 7 * 86_400_000).toISOString(),
      });

      if ("id" in res) {
        await createShopSession(res.id);
        return { ok: true };
      }
      if (res.error === "phone") return { ok: false, error: "Bu telefonla zaten bir mağaza var." };
      if (res.error === "slug") continue; // yarış durumu, yeni slug dene
      // Gerçek nedeni de göster ki sorun hemen anlaşılsın (kurulum aşamasında işe yarar)
      const detail = res.detail ? ` Neden: ${res.detail}` : "";
      return { ok: false, error: `Mağaza oluşturulamadı.${detail}` };
    }
    return { ok: false, error: "Mağaza adresi üretilemedi, farklı bir ad deneyin." };
  } catch (e) {
    console.error("[registerShop]", e);
    const msg = e instanceof Error ? e.message : String(e);
    return { ok: false, error: `Beklenmeyen bir hata oluştu. Neden: ${friendlyError(msg)}` };
  }
}

/** Kurulum hatalarını (Supabase tabloları yok, anahtar yanlış vb.) anlaşılır Türkçeye çevirir. */
function friendlyError(msg: string): string {
  if (/schema cache|does not exist|PGRST205|42P01/i.test(msg)) {
    return "Supabase tabloları yok. supabase/schema.sql dosyasını Supabase > SQL Editor'da çalıştırın.";
  }
  if (/invalid api key|jwt|apikey/i.test(msg)) {
    return "Supabase anahtarı geçersiz. SUPABASE_SERVICE_ROLE_KEY olarak 'service_role' anahtarını girin.";
  }
  if (/fetch failed|ENOTFOUND|ECONNREFUSED/i.test(msg)) {
    return "Supabase adresine ulaşılamıyor. NEXT_PUBLIC_SUPABASE_URL değerini kontrol edin.";
  }
  return msg.slice(0, 200);
}

export async function loginShop(input: { phone: string; pin: string }): Promise<Result> {
  try {
    const phone = normalizePhone(input.phone ?? "");
    const pin = (input.pin ?? "").trim();
    if (!phone || !/^\d{4}$/.test(pin)) {
      return { ok: false, error: "Telefon ve 4 haneli PIN girin." };
    }

    const ip = await clientIp();
    const key = `login:${phone}`;
    if (!hit(key, 5, 10 * 60 * 1000) || !hit(`login-ip:${ip}`, 30, 10 * 60 * 1000)) {
      return { ok: false, error: "Çok fazla hatalı deneme. 10 dakika sonra tekrar deneyin." };
    }

    const creds = await getStore().getShopCreds(phone);
    const valid = creds ? await bcrypt.compare(pin, creds.pin_code) : false;
    if (!creds || !valid) {
      return { ok: false, error: "Telefon veya PIN hatalı." };
    }

    clearHits(key);
    await createShopSession(creds.id);
    return { ok: true };
  } catch (e) {
    console.error(e);
    return { ok: false, error: "Beklenmeyen bir hata oluştu." };
  }
}

export async function logoutShop() {
  await destroyShopSession();
}
