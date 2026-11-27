"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Clock, Flower2, MapPin, Minus, Phone, Plus, ShoppingBag, Sparkles } from "lucide-react";
import type { Product, Shop } from "@/lib/types";
import { themeStyle } from "@/lib/themes";
import { cn, formatPhone, formatPrice, isOpenNow } from "@/lib/utils";
import { CartDrawer, WhatsAppIcon, type CartLine } from "./CartDrawer";
import { ProductImage } from "./ProductImage";

interface Props {
  shop: Shop;
  products: Product[];
  demo?: boolean;
}

export function Storefront({ shop, products, demo = false }: Props) {
  const lux = shop.theme === "botanical_luxury";
  const storageKey = `cv-cart-${shop.slug}`;

  const [category, setCategory] = useState("Tümü");
  const [cart, setCart] = useState<Record<string, number>>({});
  const [loaded, setLoaded] = useState(false);
  const [open, setOpen] = useState(false);
  const [openNow, setOpenNow] = useState<boolean | null>(null);
  const [bump, setBump] = useState(0);

  // Sepeti hatırla
  useEffect(() => {
    try {
      const raw = JSON.parse(localStorage.getItem(storageKey) || "{}");
      const valid: Record<string, number> = {};
      for (const p of products) {
        if (p.in_stock && raw[p.id] > 0) valid[p.id] = Math.min(99, raw[p.id]);
      }
      setCart(valid);
    } catch {}
    setLoaded(true);
  }, [storageKey, products]);

  useEffect(() => {
    if (loaded) localStorage.setItem(storageKey, JSON.stringify(cart));
  }, [cart, loaded, storageKey]);

  useEffect(() => {
    setOpenNow(isOpenNow(shop.working_hours));
    const t = setInterval(() => setOpenNow(isOpenNow(shop.working_hours)), 60_000);
    return () => clearInterval(t);
  }, [shop.working_hours]);

  const categories = useMemo(() => {
    const seen: string[] = [];
    products.forEach((p) => p.category && !seen.includes(p.category) && seen.push(p.category));
    return ["Tümü", ...seen];
  }, [products]);

  const visible = useMemo(
    () => (category === "Tümü" ? products : products.filter((p) => p.category === category)),
    [products, category]
  );

  const lines: CartLine[] = useMemo(
    () => products.filter((p) => cart[p.id] > 0).map((p) => ({ product: p, qty: cart[p.id] })),
    [products, cart]
  );
  const count = lines.reduce((s, l) => s + l.qty, 0);
  const total = lines.reduce((s, l) => s + Number(l.product.price) * l.qty, 0);

  const inc = useCallback((id: string) => {
    setCart((c) => ({ ...c, [id]: Math.min(99, (c[id] ?? 0) + 1) }));
    setBump((b) => b + 1);
  }, []);
  const dec = useCallback((id: string) => {
    setCart((c) => {
      const n = (c[id] ?? 0) - 1;
      const { [id]: _drop, ...rest } = c;
      void _drop;
      return n > 0 ? { ...rest, [id]: n } : rest;
    });
  }, []);
  const remove = useCallback((id: string) => {
    setCart((c) => {
      const { [id]: _drop, ...rest } = c;
      void _drop;
      return rest;
    });
  }, []);

  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(shop.address)}`;

  const hoursBadge = (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold",
        lux ? "rounded-none border border-t-accent/60 text-t-accent" : "rounded-full bg-white/80 text-t-text shadow-sm"
      )}
    >
      {openNow === null ? (
        <Clock size={13} />
      ) : (
        <span className={cn("h-2 w-2 rounded-full", openNow ? "animate-pulse bg-emerald-500" : "bg-red-500")} />
      )}
      {openNow === null ? "" : openNow ? "Açık · " : "Kapalı · "}
      {shop.working_hours}
    </span>
  );

  const logo = (
    <div
      className={cn(
        "flex shrink-0 items-center justify-center overflow-hidden bg-white",
        lux
          ? "h-24 w-24 rounded-full ring-2 ring-t-accent ring-offset-4 ring-offset-t-primary"
          : "h-20 w-20 rounded-3xl shadow-md ring-4 ring-white sm:h-24 sm:w-24"
      )}
    >
      {shop.logo_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={shop.logo_url} alt={shop.shop_name} referrerPolicy="no-referrer" className="h-full w-full object-cover" />
      ) : (
        <Flower2 size={lux ? 40 : 34} className="text-t-primary" />
      )}
    </div>
  );

  return (
    <div style={themeStyle(shop.theme)} className={cn("min-h-dvh bg-t-bg text-t-text", lux ? "font-sans" : "font-sans")}>
      {demo && (
        <div className="sticky top-0 z-40 flex items-center justify-between gap-2 bg-stone-900 px-4 py-2 text-xs text-white sm:text-sm">
          <span className="flex items-center gap-1.5">
            <Sparkles size={14} className="text-amber-300" /> Canlı demo — {lux ? "Botanical Luxury" : "Modern Pastel"}
          </span>
          <span className="flex items-center gap-3">
            <Link
              href={`/demo/${lux ? "modern_pastel" : "botanical_luxury"}`}
              className="underline-offset-2 hover:underline"
            >
              Diğer temayı gör
            </Link>
            <Link href="/" className="rounded-full bg-amber-300 px-3 py-1 font-semibold text-stone-900">
              Kendi mağazanı kur
            </Link>
          </span>
        </div>
      )}

      {/* HEADER */}
      {lux ? (
        <header className="relative overflow-hidden bg-t-primary text-t-primary-fg">
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.07]"
            style={{
              backgroundImage:
                "radial-gradient(circle at 20% 20%, #fff 1px, transparent 1px), radial-gradient(circle at 70% 60%, #fff 1px, transparent 1px)",
              backgroundSize: "36px 36px, 52px 52px",
            }}
          />
          <div className="relative mx-auto flex max-w-6xl flex-col items-center px-5 pb-10 pt-10 text-center sm:pt-14">
            {logo}
            <div className="mt-5 flex items-center gap-3 text-t-accent">
              <span className="h-px w-10 bg-t-accent/70" />
              <Flower2 size={16} />
              <span className="h-px w-10 bg-t-accent/70" />
            </div>
            <h1 className="mt-3 animate-fade-up font-serif text-3xl font-bold tracking-wide sm:text-5xl">{shop.shop_name}</h1>
            <div className="mt-4">{hoursBadge}</div>
            {shop.address && (
              <a
                href={mapsUrl}
                target="_blank"
                rel="noopener"
                className="mt-4 inline-flex items-start gap-1.5 text-sm text-t-primary-fg/80 hover:text-t-accent"
              >
                <MapPin size={15} className="mt-0.5 shrink-0" /> <span className="text-left">{shop.address}</span>
              </a>
            )}
          </div>
          <div className="h-1 bg-gradient-to-r from-transparent via-t-accent to-transparent" />
        </header>
      ) : (
        <header className="relative overflow-hidden rounded-b-[2.5rem] bg-gradient-to-br from-[#E6EFE7] via-[#F3EDE4] to-[#F8E4E3] pb-8 pt-8 sm:pt-12">
          <div className="pointer-events-none absolute -right-10 -top-10 h-48 w-48 rounded-full bg-t-accent/15 blur-2xl" />
          <div className="pointer-events-none absolute -left-10 bottom-0 h-40 w-40 rounded-full bg-t-primary/15 blur-2xl" />
          <div className="relative mx-auto flex max-w-6xl flex-col gap-5 px-5 sm:flex-row sm:items-center sm:gap-7">
            {logo}
            <div className="min-w-0 animate-fade-up">
              <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{shop.shop_name}</h1>
              <div className="mt-3 flex flex-wrap items-center gap-2">{hoursBadge}</div>
              {shop.address && (
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener"
                  className="mt-3 inline-flex items-start gap-1.5 text-sm text-t-muted hover:text-t-primary"
                >
                  <MapPin size={15} className="mt-0.5 shrink-0 text-t-accent" /> {shop.address}
                </a>
              )}
            </div>
          </div>
        </header>
      )}

      {/* KATEGORİ HAPLARI */}
      <nav
        className={cn(
          "sticky z-30 border-b border-t-border/70 bg-t-bg/90 backdrop-blur-md",
          demo ? "top-[36px] sm:top-[40px]" : "top-0"
        )}
        aria-label="Kategoriler"
      >
        <div className="no-scrollbar mx-auto flex max-w-6xl gap-2 overflow-x-auto px-5 py-3">
          {categories.map((c) => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              className={cn(
                "shrink-0 whitespace-nowrap px-4 py-2 text-sm font-medium transition",
                lux ? "rounded-none border uppercase tracking-wider text-xs" : "rounded-full",
                category === c
                  ? lux
                    ? "border-t-primary bg-t-primary text-t-primary-fg"
                    : "bg-t-primary text-t-primary-fg shadow-md shadow-t-primary/20"
                  : lux
                  ? "border-t-border bg-t-surface text-t-muted hover:border-t-accent hover:text-t-text"
                  : "bg-t-surface text-t-muted shadow-sm hover:text-t-text"
              )}
            >
              {c}
            </button>
          ))}
        </div>
      </nav>

      {/* ÜRÜNLER */}
      <main className={cn("mx-auto max-w-6xl px-4 pt-6 sm:px-5", count > 0 ? "pb-32" : "pb-12")}>
        {visible.length === 0 ? (
          <div className="flex flex-col items-center py-24 text-center text-t-muted">
            <Flower2 size={48} className="mb-3 opacity-30" />
            Bu kategoride henüz ürün yok.
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
            {visible.map((p, i) => {
              const qty = cart[p.id] ?? 0;
              return (
                <article
                  key={p.id}
                  style={{ animationDelay: `${Math.min(i, 8) * 50}ms` }}
                  className={cn(
                    "group flex animate-fade-up flex-col overflow-hidden bg-t-surface transition",
                    lux
                      ? "rounded-none border border-t-border hover:border-t-accent hover:shadow-xl"
                      : "rounded-3xl p-2 shadow-[0_2px_14px_-4px_rgba(60,60,40,0.12)] hover:-translate-y-1 hover:shadow-xl sm:p-2.5"
                  )}
                >
                  <div className={cn("relative aspect-[4/5] overflow-hidden", lux ? "" : "rounded-2xl")}>
                    <ProductImage
                      src={p.image_url}
                      alt={p.name}
                      className={cn(
                        "h-full w-full transition duration-500 group-hover:scale-105",
                        !p.in_stock && "opacity-60 grayscale"
                      )}
                    />
                    {!p.in_stock && (
                      <span
                        className={cn(
                          "absolute left-2 top-2 bg-stone-900/85 px-3 py-1 text-xs font-bold text-white",
                          lux ? "rounded-none uppercase tracking-wider" : "rounded-full"
                        )}
                      >
                        Tükendi
                      </span>
                    )}
                    {qty > 0 && (
                      <span className="absolute right-2 top-2 flex h-7 min-w-7 items-center justify-center rounded-full bg-t-accent px-2 text-xs font-bold text-white shadow">
                        {qty}
                      </span>
                    )}
                  </div>

                  <div className={cn("flex flex-1 flex-col", lux ? "p-3 sm:p-4" : "px-2 pb-1 pt-3")}>
                    <h3
                      className={cn(
                        "line-clamp-2 leading-snug",
                        lux ? "font-serif text-base font-semibold sm:text-lg" : "text-sm font-bold sm:text-base"
                      )}
                    >
                      {p.name}
                    </h3>
                    {p.description && (
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-t-muted sm:text-sm">{p.description}</p>
                    )}
                    <div className="mt-auto pt-3">
                      <p
                        className={cn(
                          "mb-2.5 text-lg font-bold sm:text-xl",
                          lux ? "font-serif text-t-primary" : "text-t-accent"
                        )}
                      >
                        {formatPrice(Number(p.price))}
                      </p>

                      {!p.in_stock ? (
                        <button
                          disabled
                          className={cn(
                            "w-full cursor-not-allowed bg-stone-200 py-2.5 text-sm font-semibold text-stone-500",
                            lux ? "rounded-none" : "rounded-full"
                          )}
                        >
                          Tükendi
                        </button>
                      ) : qty === 0 ? (
                        <button
                          onClick={() => inc(p.id)}
                          className={cn(
                            "flex w-full items-center justify-center gap-2 bg-t-primary py-2.5 text-sm font-semibold text-t-primary-fg transition active:scale-95",
                            lux
                              ? "rounded-none uppercase tracking-widest hover:bg-t-accent"
                              : "rounded-full hover:brightness-110"
                          )}
                        >
                          <Plus size={16} /> Sepete Ekle
                        </button>
                      ) : (
                        <div
                          className={cn(
                            "flex w-full items-center justify-between border-2 border-t-primary text-t-primary",
                            lux ? "rounded-none" : "rounded-full"
                          )}
                        >
                          <button onClick={() => dec(p.id)} className="p-2.5" aria-label="Azalt">
                            <Minus size={16} />
                          </button>
                          <span className="font-bold tabular-nums">{qty}</span>
                          <button onClick={() => inc(p.id)} className="p-2.5" aria-label="Artır">
                            <Plus size={16} />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      {/* FOOTER */}
      <footer className="border-t border-t-border bg-t-surface/60 px-5 py-8 text-center text-sm text-t-muted">
        <p className={cn("text-base font-semibold text-t-text", lux && "font-serif text-lg")}>{shop.shop_name}</p>
        {shop.address && <p className="mt-1">{shop.address}</p>}
        <p className="mt-1">{shop.working_hours}</p>
        {!demo && (
          <a
            href={`tel:+${shop.phone}`}
            className="mt-3 inline-flex items-center gap-1.5 font-medium text-t-primary hover:underline"
          >
            <Phone size={14} /> {formatPhone(shop.phone)}
          </a>
        )}
        <p className="mt-6 text-xs opacity-70">
          <Link href="/" className="hover:underline">
            ÇiçekVitrin
          </Link>{" "}
          ile hazırlandı · Komisyonsuz WhatsApp siparişi
        </p>
      </footer>

      {/* SABİT SEPET ÇUBUĞU */}
      {count > 0 && !open && (
        <div className="pb-safe fixed inset-x-0 bottom-0 z-40 px-3 pb-3 sm:pb-5">
          <button
            onClick={() => setOpen(true)}
            className={cn(
              "mx-auto flex w-full max-w-xl animate-slide-in-up items-center justify-between bg-t-primary px-4 py-3.5 text-t-primary-fg shadow-2xl shadow-black/30 transition active:scale-[0.99]",
              lux ? "rounded-none border-t-2 border-t-accent" : "rounded-full"
            )}
          >
            <span className="flex items-center gap-3">
              <span key={bump} className="relative flex h-9 w-9 animate-pop items-center justify-center rounded-full bg-white/15">
                <ShoppingBag size={18} />
                <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-t-accent px-1 text-[11px] font-bold text-white">
                  {count}
                </span>
              </span>
              <span className="text-sm font-semibold">Sepeti Gör</span>
            </span>
            <span className={cn("flex items-center gap-2 text-lg font-bold", lux && "font-serif")}>
              {formatPrice(total)}
              <WhatsAppIcon size={18} />
            </span>
          </button>
        </div>
      )}

      <CartDrawer
        open={open}
        onClose={() => setOpen(false)}
        shop={shop}
        lines={lines}
        total={total}
        lux={lux}
        demo={demo}
        onInc={inc}
        onDec={dec}
        onRemove={remove}
        onClear={() => setCart({})}
      />
    </div>
  );
}
