import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Storefront } from "@/components/store/Storefront";
import { demoProducts, demoShop } from "@/lib/demo-data";
import { isThemeId } from "@/lib/themes";

export const metadata: Metadata = { title: "Canlı Demo Mağaza — ÇiçekVitrin", robots: { index: false } };

export default async function DemoPage({ params }: { params: Promise<{ theme: string }> }) {
  const { theme } = await params;
  if (!isThemeId(theme)) notFound();
  return <Storefront shop={demoShop(theme)} products={demoProducts()} demo />;
}
