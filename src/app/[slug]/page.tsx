import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Flower2 } from "lucide-react";
import { getStore } from "@/lib/store";
import { isShopLive } from "@/lib/utils";
import { Storefront } from "@/components/store/Storefront";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  try {
    const shop = await getStore().getShopBySlug(slug.toLowerCase());
    if (!shop) return { title: "Mağaza bulunamadı" };
    return {
      title: `${shop.shop_name} — Online Çiçek Siparişi`,
      description: `${shop.shop_name} çiçek ve buket çeşitleri. WhatsApp ile hızlı sipariş verin. ${shop.address ?? ""}`.trim(),
      openGraph: {
        title: shop.shop_name,
        description: "WhatsApp ile hızlı çiçek siparişi",
        images: shop.logo_url?.startsWith("http") ? [shop.logo_url] : undefined,
      },
    };
  } catch {
    return { title: "ÇiçekVitrin" };
  }
}

export default async function ShopPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const store = getStore();
  const shop = await store.getShopBySlug(slug.toLowerCase());
  if (!shop) notFound();

  if (!isShopLive(shop)) {
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center bg-[#FAF8F5] px-6 text-center">
        <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-brand-900 text-gold-400">
          <Flower2 size={30} />
        </div>
        <h1 className="font-serif text-3xl font-bold text-brand-900">{shop.shop_name}</h1>
        <p className="mt-3 max-w-sm text-stone-600">Bu mağaza şu anda hizmet vermiyor. Lütfen daha sonra tekrar ziyaret edin.</p>
        <Link href="/" className="mt-6 text-sm font-medium text-brand-800 underline">
          ÇiçekVitrin ana sayfa
        </Link>
      </main>
    );
  }

  const products = await store.listProducts(shop.id);
  return <Storefront shop={shop} products={products} />;
}
