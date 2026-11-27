import "server-only";
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type { Product, Shop } from "./types";

/**
 * Veri katmanı: yerel JSON dosyası (data/db.json). Dış servis / kurulum gerektirmez.
 *  - Konumu değiştirmek için DATA_DIR ortam değişkenini kullanın (örn. kalıcı disk: DATA_DIR=/data)
 *  - Mağazalar, ürünler ve yüklenen logolar bu klasörde saklanır; yedeklemek için klasörü kopyalamak yeterli.
 */

export type ShopPatch = Partial<Omit<Shop, "id" | "created_at">> & { pin_code?: string };
export type NewShop = Pick<Shop, "slug" | "shop_name" | "phone" | "trial_ends_at"> & { pin_code: string };
export type NewProduct = Omit<Product, "id" | "created_at">;
export type ProductPatch = Partial<Pick<Product, "price" | "in_stock" | "name">>;

export interface Store {
  mode: "local";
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

export const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(process.cwd(), "data");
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
      // Üretimde geçici klasöre yazmak veri kaybına yol açar; net hata ver
      if (process.env.NODE_ENV === "production") {
        throw new Error(`Veri klasörüne yazılamıyor (${DATA_DIR}). Kalıcı bir klasör için DATA_DIR ayarlayın. (${e instanceof Error ? e.message : e})`);
      }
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

/* ------------------------------------------------------------------ */

let instance: Store | null = null;

export function getStore(): Store {
  if (!instance) instance = new LocalStore();
  return instance;
}
