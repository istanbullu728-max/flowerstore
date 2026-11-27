"use server";

import * as db from "@/lib/db";
import { clearShopToken, getShopToken, setShopToken } from "@/lib/session";
import { clearHits, clientIp, hit } from "@/lib/ratelimit";
import { normalizePhone, slugify } from "@/lib/utils";

type Result = { ok: true } | { ok: false; error: string };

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

    const res = await db.registerShop(shopName, phone, pin, slugify(shopName));
    if (!res.ok) {
      if (res.error === "phone_taken") {
        return {
          ok: false,
          error: "Bu telefonla zaten bir mağaza var. 'Zaten Mağazam Var' sekmesinden giriş yapın.",
        };
      }
      return { ok: false, error: db.codeText(res.error) };
    }

    await setShopToken(res.token);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: db.explain(e) };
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
    if (!hit(key, 8, 10 * 60 * 1000) || !hit(`login-ip:${ip}`, 40, 10 * 60 * 1000)) {
      return { ok: false, error: "Çok fazla hatalı deneme. 10 dakika sonra tekrar deneyin." };
    }

    const res = await db.loginShop(phone, pin);
    if (!res.ok) {
      return { ok: false, error: res.error === "locked" ? db.codeText("locked") : "Telefon veya PIN hatalı." };
    }

    clearHits(key);
    await setShopToken(res.token);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: db.explain(e) };
  }
}

export async function logoutShop() {
  try {
    const token = await getShopToken();
    if (token) await db.logoutSession(token);
  } catch (e) {
    console.error("[logoutShop]", e);
  }
  await clearShopToken();
}
