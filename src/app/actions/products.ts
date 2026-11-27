"use server";

import * as db from "@/lib/db";
import { getShopToken } from "@/lib/session";
import type { Product } from "@/lib/types";
import { STARTER_PRODUCTS } from "@/lib/starter-products";
import { isHttpUrl } from "@/lib/utils";

type Res<T = undefined> = ({ ok: true } & (T extends undefined ? object : { data: T })) | { ok: false; error: string };

async function requireToken() {
  const token = await getShopToken();
  if (!token) throw new Error("UNAUTH");
  return token;
}

function fail(e: unknown): { ok: false; error: string } {
  if (e instanceof Error && e.message === "UNAUTH") {
    return { ok: false, error: db.codeText("unauthorized") };
  }
  return { ok: false, error: db.explain(e) };
}

export async function addProduct(input: {
  name: string;
  category: string;
  price: number;
  description: string;
  image_url: string;
}): Promise<Res<Product>> {
  try {
    const token = await requireToken();
    const name = input.name.trim().slice(0, 120);
    const category = input.category.trim().slice(0, 40) || "Diğer";
    const price = Number(input.price);
    const image_url = input.image_url.trim();

    if (!name) return { ok: false, error: "Ürün adı gerekli." };
    if (!Number.isFinite(price) || price < 0 || price > 10_000_000) return { ok: false, error: "Geçerli bir fiyat girin." };
    if (image_url && !isHttpUrl(image_url)) return { ok: false, error: "Görsel bağlantısı http:// veya https:// ile başlamalı." };

    const res = await db.addProduct(token, {
      name,
      category,
      price,
      description: input.description.trim().slice(0, 500),
      image_url,
    });
    if (!res.ok) return { ok: false, error: db.codeText(res.error) };
    return { ok: true, data: res.product };
  } catch (e) {
    return fail(e);
  }
}

export async function updateProduct(
  id: string,
  patch: { price?: number; in_stock?: boolean; name?: string }
): Promise<Res> {
  try {
    const token = await requireToken();
    const update: { price?: number; in_stock?: boolean; name?: string } = {};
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

    const res = await db.updateProduct(token, id, update);
    return res.ok ? { ok: true } : { ok: false, error: db.codeText(res.error) };
  } catch (e) {
    return fail(e);
  }
}

export async function deleteProduct(id: string): Promise<Res> {
  try {
    const token = await requireToken();
    const res = await db.deleteProduct(token, id);
    return res.ok ? { ok: true } : { ok: false, error: db.codeText(res.error) };
  } catch (e) {
    return fail(e);
  }
}

export async function addStarterProducts(): Promise<Res<Product[]>> {
  try {
    const token = await requireToken();
    const res = await db.addStarterProducts(
      token,
      STARTER_PRODUCTS.map((p) => ({
        name: p.name,
        category: p.category,
        price: p.price,
        description: p.description ?? "",
        image_url: p.image_url,
      }))
    );
    if (!res.ok) return { ok: false, error: db.codeText(res.error) };
    return { ok: true, data: res.products };
  } catch (e) {
    return fail(e);
  }
}
