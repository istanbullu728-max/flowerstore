import { cache } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Flower2 } from "lucide-react";
import { explain, storefront } from "@/lib/db";
import { Storefront } from "@/components/store/Storefront";
import { SetupNotice } from "@/components/SetupNotice";

export const dynamic = "force-dynamic";

// Aynı istekte hem metadata hem sayfa için tek veritabanı çağrısı
const load = cache((slug: string) => storefront(slug.toLowerCase()));

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  try {
    const data = await load(slug);
    if (!data) return { title: "Mağaza bulunamadı" };
    const name = data.shop.shop_name;
    if (!data.live) return { title: name, robots: { index: false } };
    return {
      title: `${name} — Online Çiçek Siparişi`,
      description: `${name} çiçek ve buket çeşitleri. WhatsApp ile hızlı sipariş verin. ${data.shop.address ?? ""}`.trim(),
      openGraph: {
        title: name,
        description: "WhatsApp ile hızlı çiçek siparişi",
        images: data.shop.logo_url?.startsWith("http") ? [data.shop.logo_url] : undefined,
      },
    };
  } catch {
    return { title: "ÇiçekVitrin" };
  }
}

export default async function ShopPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  let data;
  try {
    data = await load(slug);
  } catch (e) {
    return <SetupNotice message={explain(e)} />;
  }
  if (!data) notFound();

  if (!data.live) {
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
