import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Flower2 } from "lucide-react";
import { db } from "@/lib/supabase";
import { SHOP_COLUMNS, type Product, type Shop } from "@/lib/types";
import { isShopLive } from "@/lib/utils";
import { Storefront } from "@/components/store/Storefront";

export const dynamic = "force-dynamic";

async function load(slug: string) {
  const { data: shop } = await db().from("shops").select(SHOP_COLUMNS).eq("slug", slug.toLowerCase()).maybeSingle();
  if (!shop) return null;
  const { data: products } = await db()
    .from("products")
    .select("*")
    .eq("shop_id", (shop as unknown as Shop).id)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });
  return { shop: shop as unknown as Shop, products: (products ?? []) as Product[] };
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  try {
    const { data } = await db().from("shops").select("shop_name, address, logo_url").eq("slug", slug.toLowerCase()).maybeSingle();
    if (!data) return { title: "Mağaza bulunamadı" };
    return {
      title: `${data.shop_name} — Online Çiçek Siparişi`,
      description: `${data.shop_name} çiçek ve buket çeşitleri. WhatsApp ile hızlı sipariş verin. ${data.address ?? ""}`.trim(),
      openGraph: {
        title: data.shop_name,
        description: "WhatsApp ile hızlı çiçek siparişi",
        images: data.logo_url ? [data.logo_url] : undefined,
      },
    };
  } catch {
    return { title: "ÇiçekVitrin" };
  }
}

export default async function ShopPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = await load(slug);
  if (!data) notFound();

  if (!isShopLive(data.shop)) {
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center bg-[#FAF8F5] px-6 text-center">
        <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-brand-900 text-gold-400">
          <Flower2 size={30} />
        </div>
        <h1 className="font-serif text-3xl font-bold text-brand-900">{data.shop.shop_name}</h1>
        <p className="mt-3 max-w-sm text-stone-600">Bu mağaza şu anda hizmet vermiyor. Lütfen daha sonra tekrar ziyaret edin.</p>
        <Link href="/" className="mt-6 text-sm font-medium text-brand-800 underline">
          ÇiçekVitrin ana sayfa
        </Link>
      </main>
    );
  }

  return <Storefront shop={data.shop} products={data.products} />;
}
