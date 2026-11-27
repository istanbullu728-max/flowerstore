"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Check, Copy, Info, Minus, Plus, Send, ShoppingBag, Trash2, X } from "lucide-react";
import type { Product, Shop } from "@/lib/types";
import { formatPrice, cn } from "@/lib/utils";
import { buildOrderMessage, whatsappUrl } from "@/lib/whatsapp";
import { ProductImage } from "./ProductImage";

export interface CartLine {
  product: Product;
  qty: number;
}

const NOTE_IDEAS = [
  "İyi ki doğdun! 🎂",
  "Geçmiş olsun 🌿",
  "Seni seviyorum ❤️",
  "Tebrikler! 🎉",
  "Başınız sağolsun 🕊️",
  "Yeni yuvanız hayırlı olsun 🏡",
];

interface Props {
  open: boolean;
  onClose: () => void;
  shop: Shop;
  lines: CartLine[];
  total: number;
  lux: boolean;
  demo?: boolean;
  onInc: (id: string) => void;
  onDec: (id: string) => void;
  onRemove: (id: string) => void;
  onClear: () => void;
}

type Step = "cart" | "details" | "done";

export function CartDrawer({ open, onClose, shop, lines, total, lux, demo, onInc, onDec, onRemove, onClear }: Props) {
  const [step, setStep] = useState<Step>("cart");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [lastUrl, setLastUrl] = useState("");
  const [demoMessage, setDemoMessage] = useState<string | null>(null);

  // Müşterinin bir sonraki siparişte tekrar yazmaması için bilgileri hatırla
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("cv-customer") || "{}");
      if (saved.name) setName(saved.name);
      if (saved.phone) setPhone(saved.phone);
      if (saved.address) setAddress(saved.address);
    } catch {}
  }, []);

  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  useEffect(() => {
    if (open && step === "done") return;
    if (open && lines.length === 0) setStep("cart");
  }, [open, lines.length, step]);

  const message = useMemo(
    () =>
      buildOrderMessage({
        shopName: shop.shop_name,
        lines: lines.map((l) => ({ name: l.product.name, qty: l.qty, price: Number(l.product.price) })),
        recipient: name,
        phone,
        address,
        note,
      }),
    [shop.shop_name, lines, name, phone, address, note]
  );

  if (!open) return null;

  const validate = () => {
    const e: Record<string, string> = {};
    if (name.trim().length < 2) e.name = "Alıcı adı soyadı gerekli";
    if (phone.replace(/\D/g, "").length < 10) e.phone = "Geçerli bir telefon girin";
    if (address.trim().length < 10) e.address = "İlçe, mahalle, sokak, bina ve daire bilgisini yazın";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const send = () => {
    if (!validate()) return;
    try {
      localStorage.setItem("cv-customer", JSON.stringify({ name, phone, address }));
    } catch {}

    if (demo) {
      setDemoMessage(message);
      return;
    }
    const url = whatsappUrl(shop.phone, message);
    setLastUrl(url);
    const w = window.open(url, "_blank", "noopener");
    if (!w) window.location.href = url;
    setStep("done");
  };

  const radius = lux ? "rounded-none" : "rounded-2xl";
  const inputCls = (err?: string) =>
    cn(
      "w-full border bg-t-surface px-4 py-3 text-base text-t-text outline-none transition placeholder:text-t-muted/60 focus:border-t-primary focus:ring-4 focus:ring-t-primary/10",
      radius,
      err ? "border-red-400" : "border-t-border"
    );

  return (
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 animate-fade-in bg-black/50 backdrop-blur-[2px]" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Sepet"
        className={cn(
          "absolute inset-x-0 bottom-0 flex max-h-[94dvh] animate-slide-in-up flex-col bg-t-bg text-t-text shadow-2xl",
          "md:inset-y-0 md:left-auto md:right-0 md:max-h-none md:w-[460px] md:animate-slide-in-right",
          lux ? "rounded-t-md md:rounded-none" : "rounded-t-[2rem] md:rounded-none"
        )}
      >
        {/* Başlık */}
        <div className="flex items-center justify-between border-b border-t-border px-5 py-4">
          <div className="flex items-center gap-2">
            {step === "details" && (
              <button onClick={() => setStep("cart")} className="-ml-1 rounded-full p-1.5 hover:bg-black/5" aria-label="Geri">
                <ArrowLeft size={20} />
              </button>
            )}
            <h2 className={cn("text-lg font-bold", lux && "font-serif text-xl")}>
              {step === "cart" ? "Sepetim" : step === "details" ? "Teslimat Bilgileri" : "Sipariş Hazır"}
            </h2>
          </div>
          <button onClick={onClose} className="rounded-full p-2 hover:bg-black/5" aria-label="Kapat">
            <X size={20} />
          </button>
        </div>

        {/* İçerik */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {step === "cart" && (
            <>
              {lines.length === 0 ? (
                <div className="flex flex-col items-center py-16 text-center text-t-muted">
                  <ShoppingBag size={44} className="mb-3 opacity-40" />
                  Sepetiniz boş. Beğendiğiniz çiçekleri ekleyin.
                </div>
              ) : (
                <ul className="space-y-3">
                  {lines.map(({ product, qty }) => (
                    <li
                      key={product.id}
                      className={cn("flex gap-3 border border-t-border bg-t-surface p-2.5", lux ? "rounded-none" : "rounded-2xl")}
                    >
                      <ProductImage
                        src={product.image_url}
                        alt={product.name}
                        className={cn("h-20 w-20 shrink-0", lux ? "rounded-none" : "rounded-xl")}
                        iconSize={24}
                      />
                      <div className="flex min-w-0 flex-1 flex-col justify-between">
                        <div className="flex items-start justify-between gap-2">
                          <p className="line-clamp-2 text-sm font-semibold leading-snug">{product.name}</p>
                          <button
                            onClick={() => onRemove(product.id)}
                            className="shrink-0 rounded-full p-1 text-t-muted hover:text-red-500"
                            aria-label="Sepetten çıkar"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                        <div className="flex items-center justify-between">
                          <div className={cn("flex items-center border border-t-border", lux ? "rounded-none" : "rounded-full")}>
                            <button onClick={() => onDec(product.id)} className="p-2" aria-label="Azalt">
                              <Minus size={16} />
                            </button>
                            <span className="min-w-6 text-center text-sm font-semibold tabular-nums">{qty}</span>
                            <button onClick={() => onInc(product.id)} className="p-2" aria-label="Artır">
                              <Plus size={16} />
                            </button>
                          </div>
                          <span className="font-bold text-t-primary">{formatPrice(Number(product.price) * qty)}</span>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}

          {step === "details" && (
            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-semibold">Alıcı Adı Soyadı *</label>
                <input
                  className={inputCls(errors.name)}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Örn: Ahmet Yılmaz"
                  autoComplete="name"
                />
                {errors.name && <p className="mt-1 text-xs text-red-500">{errors.name}</p>}
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-semibold">Alıcı / İletişim Telefonu *</label>
                <input
                  className={inputCls(errors.phone)}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0532 000 00 00"
                  inputMode="tel"
                  autoComplete="tel"
                />
                {errors.phone && <p className="mt-1 text-xs text-red-500">{errors.phone}</p>}
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-semibold">Teslimat Adresi *</label>
                <textarea
                  className={cn(inputCls(errors.address), "resize-none")}
                  rows={3}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="İlçe / Mahalle / Sokak / Bina No / Daire"
                  autoComplete="street-address"
                />
                {errors.address && <p className="mt-1 text-xs text-red-500">{errors.address}</p>}
              </div>
              <div>
                <label className="mb-1.5 flex items-center justify-between text-sm font-semibold">
                  <span>
                    Çiçek Notu / Kart Mesajı <span className="font-normal text-t-muted">(opsiyonel)</span>
                  </span>
                  <span className="text-xs font-normal text-t-muted">{note.length}/200</span>
                </label>
                <textarea
                  className={cn(inputCls(), "resize-none")}
                  rows={3}
                  maxLength={200}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Kartın üzerine yazılacak mesaj…"
                />
                <div className="no-scrollbar mt-2 flex gap-2 overflow-x-auto pb-1">
                  {NOTE_IDEAS.map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setNote(n)}
                      className={cn(
                        "shrink-0 border border-t-border bg-t-surface px-3 py-1.5 text-xs text-t-muted transition hover:border-t-primary hover:text-t-primary",
                        lux ? "rounded-none" : "rounded-full"
                      )}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === "done" && (
            <div className="flex flex-col items-center py-10 text-center">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-t-primary text-t-primary-fg">
                <Check size={32} />
              </div>
              <h3 className={cn("text-xl font-bold", lux && "font-serif")}>WhatsApp açıldı</h3>
              <p className="mt-2 max-w-xs text-sm text-t-muted">
                Mesaj hazır. WhatsApp'ta <b>Gönder</b> tuşuna basarak siparişinizi çiçekçiye iletin.
              </p>
              <a
                href={lastUrl}
                target="_blank"
                rel="noopener"
                className="mt-5 inline-flex items-center gap-2 rounded-full border border-t-border px-5 py-2.5 text-sm font-semibold hover:bg-black/5"
              >
                <Send size={16} /> WhatsApp'ı tekrar aç
              </a>
            </div>
          )}
        </div>

        {/* Alt aksiyon */}
        {lines.length > 0 && step !== "done" && (
          <div className="pb-safe border-t border-t-border bg-t-surface px-5 pt-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-t-muted">Toplam Tutar</span>
              <span className={cn("text-2xl font-bold text-t-primary", lux && "font-serif")}>{formatPrice(total)}</span>
            </div>
            {step === "cart" ? (
              <button
                onClick={() => setStep("details")}
                className={cn(
                  "mb-4 flex w-full items-center justify-center gap-2 bg-t-primary py-3.5 text-base font-semibold text-t-primary-fg transition active:scale-[0.99]",
                  lux ? "rounded-none uppercase tracking-widest" : "rounded-full"
                )}
              >
                Devam Et
              </button>
            ) : (
              <button
                onClick={send}
                className={cn(
                  "mb-4 flex w-full items-center justify-center gap-2 bg-[#25D366] py-3.5 text-base font-bold text-white shadow-lg shadow-green-600/20 transition active:scale-[0.99]",
                  lux ? "rounded-none" : "rounded-full"
                )}
              >
                <WhatsAppIcon /> Siparişi WhatsApp'tan Gönder
              </button>
            )}
          </div>
        )}
        {step === "done" && (
          <div className="pb-safe border-t border-t-border bg-t-surface px-5 pt-4">
            <button
              onClick={() => {
                onClear();
                setStep("cart");
                onClose();
              }}
              className="mb-4 w-full rounded-full bg-t-primary py-3.5 font-semibold text-t-primary-fg"
            >
              Tamam, Sepeti Temizle
            </button>
          </div>
        )}

        {/* Demo modunda mesaj önizlemesi */}
        {demoMessage && (
          <div className="absolute inset-0 z-10 flex animate-fade-in items-end bg-black/60 p-3 md:items-center">
            <div className="max-h-full w-full overflow-y-auto rounded-3xl bg-white p-5 text-stone-900 shadow-2xl">
              <div className="mb-3 flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
                <Info size={18} className="mt-0.5 shrink-0" />
                Bu bir demo mağaza, mesaj gönderilmez. Gerçek mağazada çiçekçinin WhatsApp'ına şu mesaj düşer:
              </div>
              <pre className="whitespace-pre-wrap rounded-2xl bg-[#DCF8C6] p-4 font-sans text-sm leading-relaxed">{demoMessage}</pre>
              <div className="mt-4 flex gap-2">
                <button
                  onClick={() => navigator.clipboard?.writeText(demoMessage)}
                  className="flex flex-1 items-center justify-center gap-2 rounded-full border border-stone-200 py-3 text-sm font-semibold"
                >
                  <Copy size={16} /> Kopyala
                </button>
                <button
                  onClick={() => setDemoMessage(null)}
                  className="flex-1 rounded-full bg-stone-900 py-3 text-sm font-semibold text-white"
                >
                  Kapat
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function WhatsAppIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.14-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.22 3.08.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.08 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35zM12.05 21.5h-.01a9.45 9.45 0 0 1-4.82-1.32l-.35-.2-3.58.94.96-3.49-.22-.36a9.43 9.43 0 0 1-1.45-5.03c0-5.21 4.24-9.45 9.46-9.45 2.52 0 4.9.99 6.68 2.77a9.4 9.4 0 0 1 2.76 6.69c0 5.21-4.24 9.45-9.45 9.45zM20.52 3.45A11.38 11.38 0 0 0 12.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.3-1.65a11.88 11.88 0 0 0 5.68 1.45h.01c6.55 0 11.89-5.34 11.89-11.89 0-3.18-1.24-6.17-3.48-8.46z" />
    </svg>
  );
}
