import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getStore } from "@/lib/store";
import { getSessionShopId } from "@/lib/session";
import { PanelApp } from "@/components/panel/PanelApp";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Mağaza Paneli — ÇiçekVitrin", robots: { index: false } };

export default async function PanelPage() {
  const shopId = await getSessionShopId();
  if (!shopId) redirect("/");

  const store = getStore();
  const shop = await store.getShopById(shopId);
  if (!shop) redirect("/");

  return <PanelApp initialShop={shop} initialProducts={await store.listProducts(shopId)} />;
}
