import "server-only";
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { db } from "./supabase";
import { SHOP_COLUMNS, type Product, type Shop } from "./types";

/**
 * Veri katmanı: tek arayüz, iki arka uç.
 *  - Supabase anahtarları (.env.local) varsa -> Supabase (PostgreSQL + Storage)
 *  - Yoksa -> yerel dosya (data/db.json). Kurulum gerektirmez, hemen çalışır.
 */

export type ShopPatch = Partial<Omit<Shop, "id" | "created_at">> & { pin_code?: string };
export type NewShop = Pick<Shop, "slug" | "shop_name" | "phone" | "trial_ends_at"> & { pin_code: string };
export type NewProduct = Omit<Product, "id" | "created_at">;
export type ProductPatch = Partial<Pick<Product, "price" | "in_stock" | "name">>;

export interface Store {
  mode: "supabase" | "local";
  getShopById(id: string): Promise<Shop | null>;
  getShopBySlug(slug: string): Promise<Shop | null>;
  getShopCreds(phone: string): Promise<{ id: string; pin_code: string } | null>;
  getPinHash(id: string): Promise<string | null>;
  phoneTaken(phone: string, exceptId?: string): Promise<boolean>;
  takenSlugs(base: string): Promise<Set<string>>;
  createShop(n: NewShop): Promise<{ id: string } | { error: "phone" | "slug" | "unknown"; detail?: string }>;
  updateShop(id: string, patch: ShopPatch): Promise<Shop | null>;
  deleteShop(id: string): Promise<void>;
  listShops(): Promise<Shop[]>;
  listProducts(shopId: string): Promise<Product[]>;
  productCounts(): Promise<Record<string, number>>;
  countProducts(shopId: string): Promise<number>;
  minSortOrder(shopId: string): Promise<number>;
  addProduct(p: NewProduct): Promise<Product>;
  addProducts(rows: NewProduct[]): Promise<Product[]>;
  updateProduct(id: string, shopId: string, patch: ProductPatch): Promise<void>;
  deleteProduct(id: string, shopId: string): Promise<void>;
  saveLogo(shopId: string, filename: string, bytes: Uint8Array, contentType: string): Promise<string>;
}

const sortProducts = (a: Product, b: Product) =>
  a.sort_order - b.sort_order || b.created_at.localeCompare(a.created_at);

/* ===================================================================
 *  YEREL DOSYA ARKA UCU
 * =================================================================== */

type StoredShop = Shop & { pin_code: string };
interface DbFile {
  shops: StoredShop[];
  products: Product[];
}

export const DATA_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "db.json");
const ALT_DB_FILE = path.join(os.tmpdir(), "cicekvitrin-data", "db.json");

/** Proje klasörüne yazılamadıysa yedek konum kullanılmış olabilir: daha yeni olanı seç. */
function pickInitialDbFile(): string {
  try {
    if (!fs.existsSync(ALT_DB_FILE)) return DB_FILE;
    if (!fs.existsSync(DB_FILE)) return ALT_DB_FILE;
    return fs.statSync(ALT_DB_FILE).mtimeMs > fs.statSync(DB_FILE).mtimeMs ? ALT_DB_FILE : DB_FILE;
  } catch {
    return DB_FILE;
  }
}
let activeDbFile = pickInitialDbFile();

function sleepSync(ms: number) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

function stripPin(s: StoredShop): Shop {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { pin_code, ...rest } = s;
  return rest;
}

class LocalStore implements Store {
  mode = "local" as const;
  private queue: Promise<unknown> = Promise.resolve();

  private read(): DbFile {
    // Windows'ta dosya anlık kilitli olabilir (antivirüs / editör tarayıcısı) -> kısa tekrar dene
    for (let i = 0; i < 6; i++) {
      try {
        const raw = JSON.parse(fs.readFileSync(activeDbFile, "utf8"));
        return { shops: raw.shops ?? [], products: raw.products ?? [] };
      } catch (e) {
        const code = (e as NodeJS.ErrnoException).code;
        if (code === "ENOENT") break; // dosya henüz yok -> boş veritabanı
        if (code !== "EBUSY" && code !== "EPERM" && code !== "EACCES") break;
        sleepSync(40 * (i + 1));
      }
    }
    return { shops: [], products: [] };
  }

  private write(data: DbFile) {
    try {
      this.writeTo(activeDbFile, data);
    } catch (e) {
      // Proje klasörüne yazılamıyorsa (kilit / izin) geçici klasöre geç; kayıt yine de çalışsın
      const alt = ALT_DB_FILE;
      if (activeDbFile === alt) throw e;
      console.warn(`[LocalStore] ${activeDbFile} yazılamadı (${e instanceof Error ? e.message : e}); ${alt} kullanılacak`);
      try {
        const existing = fs.existsSync(activeDbFile) ? fs.readFileSync(activeDbFile, "utf8") : null;
        if (existing && !fs.existsSync(alt)) {
          fs.mkdirSync(path.dirname(alt), { recursive: true });
          fs.writeFileSync(alt, existing, "utf8");
        }
      } catch {}
      this.writeTo(alt, data);
      activeDbFile = alt;
    }
  }

  private writeTo(file: string, data: DbFile) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const json = JSON.stringify(data, null, 2);
    const tmp = `${file}.${process.pid}.tmp`;

    // 1) Önce güvenli yol: geçici dosyaya yaz, sonra yeniden adlandır (kilit varsa tekrar dene)
    for (let i = 0; i < 6; i++) {
      try {
        fs.writeFileSync(tmp, json, "utf8");
        fs.renameSync(tmp, file);
        return;
      } catch (e) {
        const code = (e as NodeJS.ErrnoException).code;
        if (code !== "EBUSY" && code !== "EPERM" && code !== "EACCES") break;
        sleepSync(40 * (i + 1));
      }
    }
    // 2) Olmazsa doğrudan üzerine yaz (yazmalar zaten sıraya dizildiği için güvenli)
    try {
      fs.rmSync(tmp, { force: true });
    } catch {}
    for (let i = 0; i < 6; i++) {
      try {
        fs.writeFileSync(file, json, "utf8");
        return;
      } catch (e) {
        const code = (e as NodeJS.ErrnoException).code;
        if (i === 5 || (code !== "EBUSY" && code !== "EPERM" && code !== "EACCES")) throw e;
        sleepSync(40 * (i + 1));
      }
    }
  }

  /** Yazmaları sıraya dizer (aynı anda iki istek dosyayı bozmasın). */
  private mutate<T>(fn: (d: DbFile) => T): Promise<T> {
    const run = this.queue.then(() => {
      const d = this.read();
      const result = fn(d);
      this.write(d);
      return result;
    });
    this.queue = run.catch(() => undefined);
    return run;
  }

  async getShopById(id: string) {
    const s = this.read().shops.find((x) => x.id === id);
    return s ? stripPin(s) : null;
  }
  async getShopBySlug(slug: string) {
    const s = this.read().shops.find((x) => x.slug === slug);
    return s ? stripPin(s) : null;
  }
  async getShopCreds(phone: string) {
    const s = this.read().shops.find((x) => x.phone === phone);
    return s ? { id: s.id, pin_code: s.pin_code } : null;
  }
  async getPinHash(id: string) {
    return this.read().shops.find((x) => x.id === id)?.pin_code ?? null;
  }
  async phoneTaken(phone: string, exceptId?: string) {
    return this.read().shops.some((x) => x.phone === phone && x.id !== exceptId);
  }
  async takenSlugs(base: string) {
    return new Set(this.read().shops.filter((s) => s.slug.startsWith(base)).map((s) => s.slug));
  }
  async createShop(n: NewShop) {
    try {
      return await this.mutate((d) => {
        if (d.shops.some((s) => s.phone === n.phone)) return { error: "phone" as const };
        if (d.shops.some((s) => s.slug === n.slug)) return { error: "slug" as const };
        const shop: StoredShop = {
          id: randomUUID(),
          slug: n.slug,
          shop_name: n.shop_name,
          phone: n.phone,
          pin_code: n.pin_code,
          logo_url: null,
          address: "",
          working_hours: "Her Gün 09:00 - 20:00",
          theme: "botanical_luxury",
          is_published: true,
          status: "trial",
          trial_ends_at: n.trial_ends_at,
          created_at: new Date().toISOString(),
        };
        d.shops.push(shop);
        return { id: shop.id };
      });
    } catch (e) {
      console.error("[LocalStore.createShop]", e);
      return { error: "unknown" as const, detail: e instanceof Error ? e.message : String(e) };
    }
  }
  async updateShop(id: string, patch: ShopPatch) {
    return this.mutate((d) => {
      const s = d.shops.find((x) => x.id === id);
      if (!s) return null;
      Object.assign(s, patch);
      return stripPin(s);
    });
  }
  async deleteShop(id: string) {
    await this.mutate((d) => {
      d.shops = d.shops.filter((s) => s.id !== id);
      d.products = d.products.filter((p) => p.shop_id !== id);
    });
  }
  async listShops() {
    return this.read()
      .shops.map(stripPin)
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  }
  async listProducts(shopId: string) {
    return this.read()
      .products.filter((p) => p.shop_id === shopId)
      .sort(sortProducts);
  }
  async productCounts() {
    const out: Record<string, number> = {};
    this.read().products.forEach((p) => (out[p.shop_id] = (out[p.shop_id] ?? 0) + 1));
    return out;
  }
  async countProducts(shopId: string) {
    return this.read().products.filter((p) => p.shop_id === shopId).length;
  }
  async minSortOrder(shopId: string) {
    const list = this.read().products.filter((p) => p.shop_id === shopId);
    return list.length ? Math.min(...list.map((p) => p.sort_order)) : 0;
  }
  async addProduct(p: NewProduct) {
    return this.mutate((d) => {
      const row: Product = { ...p, id: randomUUID(), created_at: new Date().toISOString() };
      d.products.push(row);
      return row;
    });
  }
  async addProducts(rows: NewProduct[]) {
    return this.mutate((d) => {
      const now = Date.now();
      const created = rows.map((p, i) => ({
        ...p,
        id: randomUUID(),
        created_at: new Date(now + i).toISOString(),
      }));
      d.products.push(...created);
      return created.sort(sortProducts);
    });
  }
  async updateProduct(id: string, shopId: string, patch: ProductPatch) {
    await this.mutate((d) => {
      const p = d.products.find((x) => x.id === id && x.shop_id === shopId);
      if (p) Object.assign(p, patch);
    });
  }
  async deleteProduct(id: string, shopId: string) {
    await this.mutate((d) => {
      d.products = d.products.filter((p) => !(p.id === id && p.shop_id === shopId));
    });
  }
  async saveLogo(shopId: string, filename: string, bytes: Uint8Array) {
    const dir = path.join(DATA_DIR, "uploads", shopId);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, filename), bytes);
    return `/api/uploads/${shopId}/${filename}`;
  }
}

/* ===================================================================
 *  SUPABASE ARKA UCU
 * =================================================================== */

function throwIf(error: { message: string } | null) {
  if (error) throw new Error(error.message);
}

class SupabaseStore implements Store {
  mode = "supabase" as const;

  async getShopById(id: string) {
    const { data, error } = await db().from("shops").select(SHOP_COLUMNS).eq("id", id).maybeSingle();
    throwIf(error);
    return (data as unknown as Shop) ?? null;
  }
  async getShopBySlug(slug: string) {
    const { data, error } = await db().from("shops").select(SHOP_COLUMNS).eq("slug", slug).maybeSingle();
    throwIf(error);
    return (data as unknown as Shop) ?? null;
  }
  async getShopCreds(phone: string) {
    const { data, error } = await db().from("shops").select("id, pin_code").eq("phone", phone).maybeSingle();
    throwIf(error);
    return data ?? null;
  }
  async getPinHash(id: string) {
    const { data, error } = await db().from("shops").select("pin_code").eq("id", id).maybeSingle();
    throwIf(error);
    return data?.pin_code ?? null;
  }
  async phoneTaken(phone: string, exceptId?: string) {
    let q = db().from("shops").select("id").eq("phone", phone);
    if (exceptId) q = q.neq("id", exceptId);
    const { data, error } = await q.maybeSingle();
    throwIf(error);
    return !!data;
  }
  async takenSlugs(base: string) {
    const { data, error } = await db().from("shops").select("slug").like("slug", `${base}%`);
    throwIf(error);
    return new Set((data ?? []).map((r: { slug: string }) => r.slug));
  }
  async createShop(n: NewShop) {
    const { data, error } = await db()
      .from("shops")
      .insert({ ...n, status: "trial" })
      .select("id")
      .single();
    if (!error && data) return { id: data.id as string };
    if (error?.code === "23505") return { error: error.message.includes("phone") ? ("phone" as const) : ("slug" as const) };
    console.error("[SupabaseStore.createShop]", error);
    const m = error?.message ?? "";
    const detail = /schema cache|does not exist|PGRST205|42P01/i.test(m)
      ? "Supabase tabloları yok. supabase/schema.sql dosyasını SQL Editor'da çalıştırın."
      : /invalid api key|jwt/i.test(m)
        ? "Supabase anahtarı geçersiz (service_role anahtarı gerekli)."
        : m.slice(0, 200);
    return { error: "unknown" as const, detail };
  }
  async updateShop(id: string, patch: ShopPatch) {
    const { data, error } = await db().from("shops").update(patch).eq("id", id).select(SHOP_COLUMNS).maybeSingle();
    throwIf(error);
    return (data as unknown as Shop) ?? null;
  }
  async deleteShop(id: string) {
    const { error } = await db().from("shops").delete().eq("id", id);
    throwIf(error);
  }
  async listShops() {
    const { data, error } = await db().from("shops").select(SHOP_COLUMNS).order("created_at", { ascending: false });
    throwIf(error);
    return (data ?? []) as unknown as Shop[];
  }
  async listProducts(shopId: string) {
    const { data, error } = await db()
      .from("products")
      .select("*")
      .eq("shop_id", shopId)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false });
    throwIf(error);
    return (data ?? []) as Product[];
  }
  async productCounts() {
    const { data, error } = await db().from("products").select("shop_id");
    throwIf(error);
    const out: Record<string, number> = {};
    (data ?? []).forEach((r: { shop_id: string }) => (out[r.shop_id] = (out[r.shop_id] ?? 0) + 1));
    return out;
  }
  async countProducts(shopId: string) {
    const { count, error } = await db().from("products").select("id", { count: "exact", head: true }).eq("shop_id", shopId);
    throwIf(error);
    return count ?? 0;
  }
  async minSortOrder(shopId: string) {
    const { data, error } = await db()
      .from("products")
      .select("sort_order")
      .eq("shop_id", shopId)
      .order("sort_order", { ascending: true })
      .limit(1)
      .maybeSingle();
    throwIf(error);
    return data?.sort_order ?? 0;
  }
  async addProduct(p: NewProduct) {
    const { data, error } = await db().from("products").insert(p).select("*").single();
    throwIf(error);
    return data as Product;
  }
  async addProducts(rows: NewProduct[]) {
    const { data, error } = await db().from("products").insert(rows).select("*").order("sort_order");
    throwIf(error);
    return (data ?? []) as Product[];
  }
  async updateProduct(id: string, shopId: string, patch: ProductPatch) {
    const { error } = await db().from("products").update(patch).eq("id", id).eq("shop_id", shopId);
    throwIf(error);
  }
  async deleteProduct(id: string, shopId: string) {
    const { error } = await db().from("products").delete().eq("id", id).eq("shop_id", shopId);
    throwIf(error);
  }
  async saveLogo(shopId: string, filename: string, bytes: Uint8Array, contentType: string) {
    const p = `${shopId}/${filename}`;
    const { error } = await db().storage.from("logos").upload(p, bytes, {
      contentType,
      upsert: true,
      cacheControl: "31536000",
    });
    if (error) throw new Error(error.message);
    return db().storage.from("logos").getPublicUrl(p).data.publicUrl;
  }
}

/* ------------------------------------------------------------------ */

let instance: Store | null = null;

export function hasSupabaseEnv() {
  return !!process.env.NEXT_PUBLIC_SUPABASE_URL && !!process.env.SUPABASE_SERVICE_ROLE_KEY;
}

export function getStore(): Store {
  if (!instance) instance = hasSupabaseEnv() ? new SupabaseStore() : new LocalStore();
  return instance;
}
