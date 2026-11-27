import "server-only";
import { supabase, SetupError } from "@/lib/supabase";
import type { Product, Shop, ThemeId, ShopStatus } from "@/lib/types";

/* ------------------------------------------------------------------ */
/* Hata yönetimi                                                       */
/* ------------------------------------------------------------------ */

const CODE_TEXT: Record<string, string> = {
  invalid_name: "Mağaza adı 2-60 karakter olmalı.",
  invalid_phone: "Geçerli bir cep telefonu girin (örn: 0555 123 45 67).",
  invalid_pin: "PIN tam 4 rakam olmalı.",
  phone_taken: "Bu telefon başka bir mağazada kullanılıyor.",
  conflict: "Mağaza adresi üretilemedi, farklı bir ad deneyin.",
  invalid: "Geçersiz değer.",
  locked: "Çok fazla hatalı deneme. 10 dakika sonra tekrar deneyin.",
  wrong_pin: "Mevcut PIN hatalı.",
  unauthorized: "Oturum süreniz doldu. Lütfen tekrar giriş yapın.",
  not_empty: "Örnek ürünler sadece boş mağazaya eklenir.",
  not_configured: "Yönetici şifresi henüz belirlenmemiş. Supabase SQL Editor'de admin_set_password çalıştırın.",
};

export function codeText(code: string): string {
  return CODE_TEXT[code] ?? "İşlem tamamlanamadı.";
}

/** Supabase / ağ hatalarını anlaşılır Türkçe mesaja çevirir. */
export function explain(e: unknown): string {
  if (e instanceof SetupError) return e.message;
  const msg = e instanceof Error ? e.message : String(e);
  if (/PGRST202|Could not find the function|schema cache/i.test(msg)) {
    return "Veritabanı henüz kurulmamış: supabase/schema.sql dosyasını Supabase SQL Editor'de çalıştırın.";
  }
  if (/fetch failed|ENOTFOUND|ECONNREFUSED|ETIMEDOUT|network/i.test(msg)) {
    return "Veritabanına ulaşılamadı. İnternet bağlantınızı ve Supabase URL ayarını kontrol edin.";
  }
  if (/Invalid API key|JWT|apikey/i.test(msg)) {
    return "Supabase anahtarı geçersiz. NEXT_PUBLIC_SUPABASE_ANON_KEY değerini kontrol edin.";
  }
  console.error("[db]", msg);
  return "Beklenmeyen bir hata oluştu.";
}

/** Bir RPC fonksiyonunu çağırır; Supabase hatasında Error fırlatır. */
async function rpc<T>(fn: string, args: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await supabase().rpc(fn, args);
  if (error) throw new Error(`${error.code ?? ""} ${error.message}`.trim());
  return data as T;
}

type Fail = { ok: false; error: string };
type Ok<T extends object = object> = { ok: true } & T;
export type DbResult<T extends object = object> = Ok<T> | Fail;

/* ------------------------------------------------------------------ */
/* Kimlik                                                              */
/* ------------------------------------------------------------------ */

export const registerShop = (name: string, phone: string, pin: string, slugBase: string) =>
  rpc<DbResult<{ token: string; shop: Shop }>>("register_shop", {
    p_name: name,
    p_phone: phone,
    p_pin: pin,
    p_slug_base: slugBase,
  });

export const loginShop = (phone: string, pin: string) =>
  rpc<DbResult<{ token: string; shop: Shop }>>("login_shop", { p_phone: phone, p_pin: pin });

export const logoutSession = (token: string) => rpc<unknown>("logout_session", { p_token: token });

export const whoami = (token: string) => rpc<string | null>("whoami", { p_token: token });

/* ------------------------------------------------------------------ */
/* Okuma                                                               */
/* ------------------------------------------------------------------ */

export const panelLoad = (token: string) =>
  rpc<{ shop: Shop; products: Product[] } | null>("panel_load", { p_token: token });

export type StorefrontData =
  | { live: true; shop: Shop; products: Product[] }
  | { live: false; shop: { shop_name: string } }
  | null;

export const storefront = (slug: string) => rpc<StorefrontData>("storefront", { p_slug: slug });

/* ------------------------------------------------------------------ */
/* Panel işlemleri                                                     */
/* ------------------------------------------------------------------ */

export const updateTheme = (token: string, theme: ThemeId) =>
  rpc<DbResult>("panel_update_theme", { p_token: token, p_theme: theme });

export const updateSettings = (
  token: string,
  v: { name: string; phone: string; address: string; hours: string; published: boolean; logo: string }
) =>
  rpc<DbResult<{ shop: Shop }>>("panel_update_settings", {
    p_token: token,
    p_name: v.name,
    p_phone: v.phone,
    p_address: v.address,
    p_hours: v.hours,
    p_published: v.published,
    p_logo: v.logo,
  });

export const changePin = (token: string, current: string, next: string) =>
  rpc<DbResult>("panel_change_pin", { p_token: token, p_current: current, p_new: next });

export const addProduct = (
  token: string,
  v: { name: string; category: string; price: number; description: string; image_url: string }
) =>
  rpc<DbResult<{ product: Product }>>("product_add", {
    p_token: token,
    p_name: v.name,
    p_category: v.category,
    p_price: v.price,
    p_description: v.description,
    p_image_url: v.image_url,
  });

export const updateProduct = (
  token: string,
  id: string,
  v: { price?: number; in_stock?: boolean; name?: string }
) =>
  rpc<DbResult>("product_update", {
    p_token: token,
    p_id: id,
    p_price: v.price ?? null,
    p_in_stock: v.in_stock ?? null,
    p_name: v.name ?? null,
  });

export const deleteProduct = (token: string, id: string) =>
  rpc<DbResult>("product_delete", { p_token: token, p_id: id });

export const addStarterProducts = (
  token: string,
  rows: { name: string; category: string; price: number; description: string; image_url: string }[]
) => rpc<DbResult<{ products: Product[] }>>("products_add_starter", { p_token: token, p_rows: rows });

/* ------------------------------------------------------------------ */
/* Logo → Supabase Storage "logos" (public bucket)                     */
/* ------------------------------------------------------------------ */

export async function uploadLogoFile(shopId: string, file: File, ext: string): Promise<string> {
  const path = `${shopId}/logo-${Date.now()}.${ext}`;
  const sb = supabase();
  const { error } = await sb.storage.from("logos").upload(path, file, {
    contentType: file.type,
    cacheControl: "31536000",
    upsert: false,
  });
  if (error) throw new Error(error.message);
  return sb.storage.from("logos").getPublicUrl(path).data.publicUrl;
}

/* ------------------------------------------------------------------ */
/* Super admin                                                         */
/* ------------------------------------------------------------------ */

export const adminLogin = (password: string) =>
  rpc<DbResult<{ token: string }>>("admin_login", { p_password: password });

export const adminLogout = (token: string) => rpc<unknown>("admin_logout", { p_token: token });

export const adminList = (token: string) =>
  rpc<{ shops: Shop[]; counts: Record<string, number> } | null>("admin_list", { p_token: token });

export const adminSetStatus = (token: string, shop: string, status: ShopStatus) =>
  rpc<DbResult>("admin_set_status", { p_token: token, p_shop: shop, p_status: status });

export const adminExtendTrial = (token: string, shop: string, days: number) =>
  rpc<DbResult>("admin_extend_trial", { p_token: token, p_shop: shop, p_days: days });

export const adminSetPublished = (token: string, shop: string, published: boolean) =>
  rpc<DbResult>("admin_set_published", { p_token: token, p_shop: shop, p_published: published });

export const adminDeleteShop = (token: string, shop: string) =>
  rpc<DbResult>("admin_delete_shop", { p_token: token, p_shop: shop });

export const adminResetPin = (token: string, shop: string, pin: string) =>
  rpc<DbResult>("admin_reset_pin", { p_token: token, p_shop: shop, p_pin: pin });
