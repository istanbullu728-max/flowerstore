"use server";

import { db } from "@/lib/supabase";
import { getSessionShopId } from "@/lib/session";
import type { Product } from "@/lib/types";
import { STARTER_PRODUCTS } from "@/lib/starter-products";
import { isHttpUrl } from "@/lib/utils";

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

export async function addProduct(input: {
  name: string;
  category: string;
  price: number;
  description: string;
  image_url: string;
}): Promise<Res<Product>> {
  try {
    const shop_id = await requireShopId();
    const name = input.name.trim().slice(0, 120);
    const category = input.category.trim().slice(0, 40) || "Diğer";
    const price = Number(input.price);
    const image_url = input.image_url.trim();

    if (!name) return { ok: false, error: "Ürün adı gerekli." };
    if (!Number.isFinite(price) || price < 0 || price > 10_000_000) return { ok: false, error: "Geçerli bir fiyat girin." };
    if (image_url && !isHttpUrl(image_url)) return { ok: false, error: "Görsel bağlantısı http:// veya https:// ile başlamalı." };

    // Yeni ürün listenin başında görünsün
    const { data: first } = await db()
      .from("products")
      .select("sort_order")
      .eq("shop_id", shop_id)
      .order("sort_order", { ascending: true })
      .limit(1)
      .maybeSingle();

    const { data, error } = await db()
      .from("products")
      .insert({
        shop_id,
        name,
        category,
        price,
        description: input.description.trim().slice(0, 500) || null,
        image_url,
        sort_order: (first?.sort_order ?? 0) - 1,
      })
      .select("*")
      .single();
    if (error) throw error;
    return { ok: true, data: data as Product };
  } catch (e) {
    return fail(e);
  }
}

export async function updateProduct(
  id: string,
  patch: { price?: number; in_stock?: boolean; name?: string }
): Promise<Res> {
  try {
    const shop_id = await requireShopId();
    const update: Record<string, unknown> = {};
    if (patch.price !== undefined) {
      const p = Number(patch.price);
      if (!Number.isFinite(p) || p < 0 || p > 10_000_000) return { ok: false, error: "Geçerli bir fiyat girin." };
      update.price = p;
    }
    if (patch.in_stock !== undefined) update.in_stock = !!patch.in_stock;
    if (patch.name !== undefined) {
      const n = patch.name.trim().slice(0, 120);
      if (!n) return { ok: false, error: "Ürün adı boş olamaz." };
      update.name = n;
    }
    if (!Object.keys(update).length) return { ok: true };

    const { error } = await db().from("products").update(update).eq("id", id).eq("shop_id", shop_id);
    if (error) throw error;
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function deleteProduct(id: string): Promise<Res> {
  try {
    const shop_id = await requireShopId();
    const { error } = await db().from("products").delete().eq("id", id).eq("shop_id", shop_id);
    if (error) throw error;
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function addStarterProducts(): Promise<Res<Product[]>> {
  try {
    const shop_id = await requireShopId();
    const { count } = await db().from("products").select("id", { count: "exact", head: true }).eq("shop_id", shop_id);
    if ((count ?? 0) > 0) return { ok: false, error: "Örnek ürünler sadece boş mağazaya eklenir." };

    const rows = STARTER_PRODUCTS.map((p, i) => ({ ...p, shop_id, sort_order: i }));
    const { data, error } = await db().from("products").insert(rows).select("*").order("sort_order");
    if (error) throw error;
    return { ok: true, data: data as Product[] };
  } catch (e) {
    return fail(e);
  }
}
