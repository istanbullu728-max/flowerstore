import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { explain, panelLoad } from "@/lib/db";
import { getShopToken } from "@/lib/session";
import { PanelApp } from "@/components/panel/PanelApp";
import { SetupNotice } from "@/components/SetupNotice";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Mağaza Paneli — ÇiçekVitrin", robots: { index: false } };

export default async function PanelPage() {
  const token = await getShopToken();
  if (!token) redirect("/");

  let data;
  try {
    data = await panelLoad(token);
  } catch (e) {
    return <SetupNotice message={explain(e)} />;
  }
  if (!data) redirect("/");

  return <PanelApp initialShop={data.shop} initialProducts={data.products} />;
}
