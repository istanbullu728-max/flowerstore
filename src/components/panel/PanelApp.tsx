"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Circle,
  Copy,
  ExternalLink,
  Flower2,
  LogOut,
  Package,
  Palette,
  Settings,
  Share2,
} from "lucide-react";
import type { Product, Shop } from "@/lib/types";
import { cn, effectiveStatus, trialDaysLeft } from "@/lib/utils";
import { logoutShop } from "@/app/actions/auth";
import { useToast } from "@/components/ui/Toast";
import { ProductsTab } from "./ProductsTab";
import { ThemeTab } from "./ThemeTab";
import { SettingsTab } from "./SettingsTab";

type Tab = "products" | "theme" | "settings";

const TABS: Array<{ id: Tab; label: string; icon: typeof Package }> = [
  { id: "products", label: "Ürünler", icon: Package },
  { id: "theme", label: "Tasarım", icon: Palette },
  { id: "settings", label: "Ayarlar", icon: Settings },
];

export function PanelApp({ initialShop, initialProducts }: { initialShop: Shop; initialProducts: Product[] }) {
  const router = useRouter();
  const toast = useToast();
  const [shop, setShop] = useState(initialShop);
  const [products, setProducts] = useState(initialProducts);
  const [tab, setTab] = useState<Tab>("products");
  const [origin, setOrigin] = useState(process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ?? "");

  useEffect(() => {
    if (!origin) setOrigin(window.location.origin);
  }, [origin]);

  const status = effectiveStatus(shop);
  const days = trialDaysLeft(shop.trial_ends_at);
  const link = `${origin}/${shop.slug}`;
  const support = process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      toast("Mağaza linki kopyalandı ✓");
    } catch {
      toast("Kopyalanamadı, linke basılı tutup kopyalayın", "error");
    }
  };

  const shareText = `🌸 ${shop.shop_name} artık online! Çiçeklerimizi inceleyin, WhatsApp'tan kolayca sipariş verin:\n${link}`;

  const checklist = [
    { label: "İlk ürününü ekle", done: products.length > 0, go: "products" as Tab },
    { label: "Logo yükle", done: !!shop.logo_url, go: "settings" as Tab },
    { label: "Adres ve saatleri yaz", done: shop.address.trim().length > 5, go: "settings" as Tab },
  ];
  const doneCount = checklist.filter((c) => c.done).length;

  return (
    <div className="min-h-dvh bg-[#F6F3EE] pb-28 md:pb-12">
      {/* Üst çubuk */}
      <header className="sticky top-0 z-30 border-b border-stone-200/70 bg-[#F6F3EE]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-900 text-gold-400">
              <Flower2 size={19} />
            </span>
            <div className="min-w-0">
              <p className="truncate font-serif text-base font-bold leading-tight text-brand-900">{shop.shop_name}</p>
              <p className="text-[11px] leading-tight text-stone-500">Mağaza Paneli</p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <nav className="mr-2 hidden rounded-2xl bg-white p-1 shadow-sm md:flex">
              {TABS.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  onClick={() => setTab(id)}
                  className={cn(
                    "flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition",
                    tab === id ? "bg-brand-900 text-white" : "text-stone-500 hover:text-stone-800"
                  )}
                >
                  <Icon size={16} /> {label}
                </button>
              ))}
            </nav>
            <button
              onClick={async () => {
                await logoutShop();
                router.push("/");
                router.refresh();
              }}
              className="rounded-full p-2.5 text-stone-500 hover:bg-white"
              aria-label="Çıkış yap"
              title="Çıkış yap"
            >
              <LogOut size={19} />
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-3xl space-y-4 px-4 pt-4">
        {/* Bilgi kartı */}
        <section className="overflow-hidden rounded-3xl bg-brand-900 p-5 text-white shadow-lg">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-emerald-200/70">Mağaza durumu</p>
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                {status === "trial" && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-gold-500 px-3 py-1 text-sm font-bold text-brand-950">
                    Deneme · {days} gün kaldı
                  </span>
                )}
                {status === "active" && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400 px-3 py-1 text-sm font-bold text-brand-950">
                    <Check size={14} /> Aktif
                  </span>
                )}
                {status === "expired" && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-red-500 px-3 py-1 text-sm font-bold">
                    <AlertTriangle size={14} /> Süre doldu
                  </span>
                )}
                <span
                  className={cn(
                    "rounded-full px-3 py-1 text-xs font-semibold",
                    shop.is_published && status !== "expired" ? "bg-white/15 text-white" : "bg-white/10 text-white/60"
                  )}
                >
                  {shop.is_published && status !== "expired" ? "● Yayında" : "○ Yayında değil"}
                </span>
              </div>
            </div>
          </div>

          {status === "expired" && (
            <p className="mt-3 rounded-2xl bg-red-500/20 p-3 text-sm text-red-50">
              Deneme süreniz bitti, mağazanız müşterilere kapalı. Verileriniz saklanıyor.{" "}
              {support && (
                <a
                  className="font-bold underline"
                  href={`https://wa.me/${support}?text=${encodeURIComponent(`Merhaba, ${shop.shop_name} mağazamı aktif etmek istiyorum.`)}`}
                  target="_blank"
                  rel="noopener"
                >
                  Aktif etmek için bize yazın
                </a>
              )}
            </p>
          )}

          <button
            onClick={copy}
            className="mt-4 flex w-full items-center justify-between gap-2 rounded-2xl bg-black/25 px-4 py-3 text-left transition active:scale-[0.99]"
          >
            <span className="min-w-0">
              <span className="block text-[11px] text-emerald-200/70">Mağaza linkin</span>
              <span className="block truncate text-sm font-semibold">{link.replace(/^https?:\/\//, "")}</span>
            </span>
            <Copy size={18} className="shrink-0 text-gold-400" />
          </button>

          <div className="mt-3 grid grid-cols-3 gap-2">
            <button onClick={copy} className="flex flex-col items-center gap-1 rounded-2xl bg-white/10 py-3 text-xs font-semibold transition hover:bg-white/20 active:scale-95">
              <Copy size={20} /> Kopyala
            </button>
            <a
              href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
              target="_blank"
              rel="noopener"
              className="flex flex-col items-center gap-1 rounded-2xl bg-[#25D366] py-3 text-xs font-bold text-white transition hover:brightness-105 active:scale-95"
            >
              <Share2 size={20} /> WhatsApp'ta Paylaş
            </a>
            <a
              href={`/${shop.slug}`}
              target="_blank"
              rel="noopener"
              className="flex flex-col items-center gap-1 rounded-2xl bg-gold-500 py-3 text-xs font-bold text-brand-950 transition hover:bg-gold-400 active:scale-95"
            >
              <ExternalLink size={20} /> Mağazayı Gör
            </a>
          </div>
        </section>

        {/* Kurulum kontrol listesi */}
        {doneCount < checklist.length && (
          <section className="rounded-3xl border border-stone-200 bg-white p-4 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-sm font-bold text-brand-900">Kurulumu tamamla</p>
              <span className="text-xs font-semibold text-stone-500">
                {doneCount}/{checklist.length}
              </span>
            </div>
            <div className="mb-3 h-2 overflow-hidden rounded-full bg-stone-100">
              <div
                className="h-full rounded-full bg-gradient-to-r from-brand-600 to-gold-500 transition-all"
                style={{ width: `${(doneCount / checklist.length) * 100}%` }}
              />
            </div>
            <ul className="space-y-1">
              {checklist.map((c) => (
                <li key={c.label}>
                  <button
                    onClick={() => setTab(c.go)}
                    disabled={c.done}
                    className="flex w-full items-center gap-2.5 rounded-xl px-2 py-2 text-left text-sm hover:bg-stone-50 disabled:hover:bg-transparent"
                  >
                    {c.done ? <CheckCircle2 size={20} className="text-emerald-500" /> : <Circle size={20} className="text-stone-300" />}
                    <span className={c.done ? "text-stone-400 line-through" : "font-medium text-stone-700"}>{c.label}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Sekmeler */}
        {tab === "products" && <ProductsTab products={products} setProducts={setProducts} />}
        {tab === "theme" && <ThemeTab shop={shop} setShop={setShop} />}
        {tab === "settings" && <SettingsTab shop={shop} setShop={setShop} />}
      </div>

      {/* Mobil alt gezinme */}
      <nav className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-stone-200 bg-white/95 backdrop-blur-md md:hidden">
        <div className="mx-auto grid max-w-md grid-cols-3">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => {
                setTab(id);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              className={cn(
                "flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-semibold transition",
                tab === id ? "text-brand-900" : "text-stone-400"
              )}
            >
              <span className={cn("flex h-8 w-14 items-center justify-center rounded-full transition", tab === id && "bg-brand-900 text-gold-400")}>
                <Icon size={20} />
              </span>
              {label}
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}
