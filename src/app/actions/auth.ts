"use server";

import bcrypt from "bcryptjs";
import { db } from "@/lib/supabase";
import { createShopSession, destroyShopSession } from "@/lib/session";
import { clearHits, clientIp, hit } from "@/lib/ratelimit";
import { RESERVED_SLUGS, normalizePhone, slugify } from "@/lib/utils";

type Result = { ok: true } | { ok: false; error: string };

async function uniqueSlug(name: string): Promise<string> {
  let base = slugify(name);
  if (RESERVED_SLUGS.has(base)) base = `${base}-cicek`;
  const { data } = await db().from("shops").select("slug").like("slug", `${base}%`);
  const taken = new Set((data ?? []).map((r: { slug: string }) => r.slug));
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
    if (!hit(`reg:${ip}`, 10, 60 * 60 * 1000)) {
      return { ok: false, error: "Çok fazla deneme yaptınız. Lütfen biraz sonra tekrar deneyin." };
    }

    const { data: existing } = await db().from("shops").select("id").eq("phone", phone).maybeSingle();
    if (existing) {
      return { ok: false, error: "Bu telefonla zaten bir mağaza var. 'Giriş Yap' sekmesini kullanın." };
    }

    const pin_code = await bcrypt.hash(pin, 8);

    for (let attempt = 0; attempt < 3; attempt++) {
      const slug = await uniqueSlug(shopName);
      const { data, error } = await db()
        .from("shops")
        .insert({
          slug,
          shop_name: shopName,
          phone,
          pin_code,
          status: "trial",
          trial_ends_at: new Date(Date.now() + 7 * 86_400_000).toISOString(),
        })
        .select("id")
        .single();

      if (!error && data) {
        await createShopSession(data.id);
        return { ok: true };
      }
      if (error?.code === "23505") {
        // slug çakışması (yarış durumu) -> tekrar dene; telefon çakışması -> bildir
        if (error.message.includes("phone")) {
          return { ok: false, error: "Bu telefonla zaten bir mağaza var." };
        }
        continue;
      }
      console.error("registerShop", error);
      return { ok: false, error: "Mağaza oluşturulamadı. Lütfen tekrar deneyin." };
    }
    return { ok: false, error: "Mağaza adresi üretilemedi, farklı bir ad deneyin." };
  } catch (e) {
    console.error(e);
    return { ok: false, error: e instanceof Error && e.message.includes("Supabase ayarları") ? e.message : "Beklenmeyen bir hata oluştu." };
  }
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

    const { data } = await db().from("shops").select("id, pin_code").eq("phone", phone).maybeSingle();
    const valid = data ? await bcrypt.compare(pin, data.pin_code) : false;
    if (!data || !valid) {
      return { ok: false, error: "Telefon veya PIN hatalı." };
    }

    clearHits(key);
    await createShopSession(data.id);
    return { ok: true };
  } catch (e) {
    console.error(e);
    return { ok: false, error: "Beklenmeyen bir hata oluştu." };
  }
}

export async function logoutShop() {
  await destroyShopSession();
}
