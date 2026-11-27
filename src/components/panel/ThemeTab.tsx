"use client";

import { useState } from "react";
import { Check, ExternalLink, Flower2, Loader2 } from "lucide-react";
import type { Shop, ThemeId } from "@/lib/types";
import { THEMES } from "@/lib/themes";
import { updateTheme } from "@/app/actions/shop";
import { useToast } from "@/components/ui/Toast";
import { cn } from "@/lib/utils";

export function ThemeTab({ shop, setShop }: { shop: Shop; setShop: React.Dispatch<React.SetStateAction<Shop>> }) {
  const toast = useToast();
  const [busy, setBusy] = useState<ThemeId | null>(null);

  const choose = async (id: ThemeId) => {
    if (id === shop.theme || busy) return;
    const prev = shop.theme;
    setBusy(id);
    setShop((s) => ({ ...s, theme: id }));
    const res = await updateTheme(id);
    setBusy(null);
    if (!res.ok) {
      setShop((s) => ({ ...s, theme: prev }));
      toast(res.error, "error");
    } else toast(`Tema değişti: ${THEMES[id].name} ✨`);
  };

  return (
    <div className="space-y-4">
      <div className="px-1">
        <h2 className="font-serif text-lg font-bold text-brand-900">Mağaza Teması</h2>
        <p className="text-sm text-stone-500">Tek tıkla seç, müşterilerin göreceği tasarım anında değişir.</p>
      </div>

      {/* Botanical Luxury */}
      <ThemeCard
        selected={shop.theme === "botanical_luxury"}
        busy={busy === "botanical_luxury"}
        onSelect={() => choose("botanical_luxury")}
        id="botanical_luxury"
        shopSlug={shop.slug}
        preview={
          <div className="bg-[#FAF8F5]">
            <div className="bg-[#064E3B] px-4 py-5 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-white ring-2 ring-[#B8923A] ring-offset-2 ring-offset-[#064E3B]">
                <Flower2 size={22} className="text-[#064E3B]" />
              </div>
              <p className="mt-2 font-serif text-lg font-bold text-[#FAF8F5]">{shop.shop_name}</p>
              <div className="mx-auto mt-2 h-px w-20 bg-[#B8923A]" />
            </div>
            <div className="grid grid-cols-3 gap-2 p-3">
              {[0, 1, 2].map((i) => (
                <div key={i} className="border border-[#E7E0D3] bg-white p-1.5">
                  <div className="aspect-square bg-gradient-to-br from-[#E9E2D2] to-[#D9CFB8]" />
                  <div className="mt-1.5 h-1.5 w-3/4 bg-stone-200" />
                  <div className="mt-1 h-2 w-1/2 bg-[#064E3B]" />
                </div>
              ))}
            </div>
          </div>
        }
        swatches={["#064E3B", "#FAF8F5", "#B8923A"]}
      />

      {/* Modern Pastel */}
      <ThemeCard
        selected={shop.theme === "modern_pastel"}
        busy={busy === "modern_pastel"}
        onSelect={() => choose("modern_pastel")}
        id="modern_pastel"
        shopSlug={shop.slug}
        preview={
          <div className="bg-[#FBF8F4]">
            <div className="rounded-b-3xl bg-gradient-to-br from-[#E6EFE7] via-[#F3EDE4] to-[#F8E4E3] px-4 py-5">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white shadow ring-4 ring-white">
                  <Flower2 size={22} className="text-[#4A7C59]" />
                </div>
                <div>
                  <p className="text-lg font-extrabold text-[#2F3A33]">{shop.shop_name}</p>
                  <span className="rounded-full bg-white/80 px-2 py-0.5 text-[10px] font-semibold text-[#2F3A33]">● Açık</span>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2 p-3">
              {[0, 1, 2].map((i) => (
                <div key={i} className="rounded-2xl bg-white p-1.5 shadow-sm">
                  <div className="aspect-square rounded-xl bg-gradient-to-br from-[#F8E4E3] to-[#E6EFE7]" />
                  <div className="mt-1.5 h-1.5 w-3/4 rounded-full bg-stone-200" />
                  <div className="mt-1 h-2 w-1/2 rounded-full bg-[#D9777F]" />
                </div>
              ))}
            </div>
          </div>
        }
        swatches={["#4A7C59", "#FBF8F4", "#D9777F"]}
      />
    </div>
  );
}

function ThemeCard({
  id,
  selected,
  busy,
  onSelect,
  preview,
  swatches,
  shopSlug,
}: {
  id: ThemeId;
  selected: boolean;
  busy: boolean;
  onSelect: () => void;
  preview: React.ReactNode;
  swatches: string[];
  shopSlug: string;
}) {
  const t = THEMES[id];
  return (
    <div
      className={cn(
        "overflow-hidden rounded-3xl border-2 bg-white shadow-sm transition",
        selected ? "border-brand-900 shadow-lg" : "border-stone-200"
      )}
    >
      <button type="button" onClick={onSelect} className="block w-full text-left" aria-pressed={selected}>
        <div className="pointer-events-none relative">
          {preview}
          {selected && (
            <span className="absolute right-3 top-3 flex items-center gap-1 rounded-full bg-brand-900 px-3 py-1 text-xs font-bold text-white shadow">
              <Check size={14} /> Seçili
            </span>
          )}
        </div>
      </button>
      <div className="flex items-center justify-between gap-3 p-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <p className="font-bold text-stone-900">{t.name}</p>
            <span className="flex -space-x-1">
              {swatches.map((c) => (
                <span key={c} className="h-4 w-4 rounded-full border border-white shadow ring-1 ring-stone-200" style={{ background: c }} />
              ))}
            </span>
          </div>
          <p className="mt-0.5 text-sm text-stone-500">{t.description}</p>
        </div>
      </div>
      <div className="flex gap-2 px-4 pb-4">
        <button
          onClick={onSelect}
          disabled={selected || busy}
          className={cn("btn flex-1 py-3", selected ? "bg-stone-100 text-stone-500" : "bg-brand-900 text-white hover:bg-brand-800")}
        >
          {busy ? <Loader2 size={18} className="animate-spin" /> : selected ? <Check size={18} /> : null}
          {selected ? "Kullanılıyor" : "Bu Temayı Seç"}
        </button>
        <a
          href={selected ? `/${shopSlug}` : `/demo/${id}`}
          target="_blank"
          rel="noopener"
          className="btn-ghost px-4 py-3"
          aria-label="Önizle"
        >
          <ExternalLink size={18} />
          <span className="hidden sm:inline">Önizle</span>
        </a>
      </div>
    </div>
  );
}
