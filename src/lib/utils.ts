import type { Shop, ShopStatus } from "./types";

export function cn(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(" ");
}

const TR_MAP: Record<string, string> = {
  ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u",
  Ç: "c", Ğ: "g", İ: "i", I: "i", Ö: "o", Ş: "s", Ü: "u",
};

/** "Gül Çiçekçilik & Ş." -> "gul-cicekcilik-s" */
export function slugify(input: string): string {
  const s = input
    .replace(/[çğıöşüÇĞİIÖŞÜ]/g, (c) => TR_MAP[c] ?? c)
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50)
    .replace(/-+$/g, "");
  return s || "cicekci";
}

/** Mağaza adresiyle çakışmaması gereken sistem yolları */
export const RESERVED_SLUGS = new Set([
  "panel", "super-admin", "admin", "demo", "api", "giris", "kayit", "login",
  "register", "_next", "static", "public", "favicon", "robots", "sitemap",
  "www", "app", "help", "destek", "about", "hakkimizda", "fiyat", "pricing",
]);

/**
 * "0555 123 45 67", "+90 555 123 45 67", "5551234567" -> "905551234567"
 * Geçersizse null.
 */
export function normalizePhone(input: string): string | null {
  let d = input.replace(/\D/g, "");
  if (d.startsWith("0090")) d = d.slice(2);
  if (d.length === 11 && d.startsWith("0")) d = "9" + d; // 0555... -> 90555...
  else if (d.length === 10) d = "90" + d;
  if (/^90[1-9]\d{9}$/.test(d)) return d;
  return null;
}

/** 905551234567 -> "0555 123 45 67" */
export function formatPhone(p: string): string {
  const d = p.replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("90")) {
    const n = d.slice(2);
    return `0${n.slice(0, 3)} ${n.slice(3, 6)} ${n.slice(6, 8)} ${n.slice(8, 10)}`;
  }
  return p;
}

/** 1200 -> "1.200 ₺", 849.5 -> "849,50 ₺" */
export function formatPrice(value: number): string {
  const n = Number(value) || 0;
  const hasDecimals = Math.abs(n % 1) > 0.0001;
  const [int, dec] = n.toFixed(hasDecimals ? 2 : 0).split(".");
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${grouped}${dec ? "," + dec : ""} ₺`;
}

export function isHttpUrl(v: string): boolean {
  try {
    const u = new URL(v);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

/** Süresi dolmuş deneme otomatik olarak "expired" sayılır. */
export function effectiveStatus(shop: Pick<Shop, "status" | "trial_ends_at">): ShopStatus {
  if (shop.status === "trial" && new Date(shop.trial_ends_at).getTime() < Date.now()) {
    return "expired";
  }
  return shop.status;
}

export function trialDaysLeft(trialEndsAt: string): number {
  const ms = new Date(trialEndsAt).getTime() - Date.now();
  return Math.max(0, Math.ceil(ms / 86_400_000));
}

export function isShopLive(shop: Shop): boolean {
  return shop.is_published && effectiveStatus(shop) !== "expired";
}

/**
 * "Her Gün 08:30 - 22:00" içinden saat aralığını bulup şu an açık mı hesaplar.
 * Saat aralığı yoksa null döner (sadece metin gösterilir).
 */
export function isOpenNow(hours: string, now = new Date()): boolean | null {
  const m = hours.match(/(\d{1,2})[:.](\d{2})\s*[-–—]\s*(\d{1,2})[:.](\d{2})/);
  if (!m) return null;
  const start = Number(m[1]) * 60 + Number(m[2]);
  const end = Number(m[3]) * 60 + Number(m[4]);
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Istanbul",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(now);
  const h = Number(parts.find((p) => p.type === "hour")?.value ?? 0) % 24;
  const mi = Number(parts.find((p) => p.type === "minute")?.value ?? 0);
  const cur = h * 60 + mi;
  if (start === end) return true;
  return start < end ? cur >= start && cur < end : cur >= start || cur < end;
}
