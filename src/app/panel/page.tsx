import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { db } from "@/lib/supabase";
import { getSessionShopId } from "@/lib/session";
import { SHOP_COLUMNS, type Product, type Shop } from "@/lib/types";
import { PanelApp } from "@/components/panel/PanelApp";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Mağaza Paneli — ÇiçekVitrin", robots: { index: false } };

export default async function PanelPage() {
  const shopId = await getSessionShopId();
  if (!shopId) redirect("/");

  const { data: shop } = await db().from("shops").select(SHOP_COLUMNS).eq("id", shopId).maybeSingle();
  if (!shop) redirect("/");

  const { data: products } = await db()
    .from("products")
    .select("*")
    .eq("shop_id", shopId)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });

  return <PanelApp initialShop={shop as unknown as Shop} initialProducts={(products ?? []) as Product[]} />;
}
