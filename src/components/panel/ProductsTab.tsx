"use client";

import { useMemo, useState, useTransition } from "react";
import { Check, ImageOff, Loader2, Plus, Search, Sparkles, Trash2, Wand2 } from "lucide-react";
import type { Product } from "@/lib/types";
import { DEFAULT_CATEGORIES } from "@/lib/themes";
import { PRODUCT_TEMPLATES } from "@/lib/starter-products";
import { addProduct, addStarterProducts, deleteProduct, updateProduct } from "@/app/actions/products";
import { cn, formatPrice, isHttpUrl } from "@/lib/utils";
import { useToast } from "@/components/ui/Toast";
import { Switch } from "@/components/ui/Switch";
import { ProductImage } from "@/components/store/ProductImage";

interface Props {
  products: Product[];
  setProducts: React.Dispatch<React.SetStateAction<Product[]>>;
}

const EMPTY = { name: "", category: "", price: "", description: "", image_url: "" };

export function ProductsTab({ products, setProducts }: Props) {
  const toast = useToast();
  const [pending, start] = useTransition();
  const [form, setForm] = useState(EMPTY);
  const [formOpen, setFormOpen] = useState(products.length === 0);
  const [imgStatus, setImgStatus] = useState<"idle" | "ok" | "error">("idle");
  const [query, setQuery] = useState("");

  const url = form.image_url.trim();
  const validUrl = url !== "" && isHttpUrl(url);

  const categories = useMemo(() => {
    const set = new Set<string>(DEFAULT_CATEGORIES);
    products.forEach((p) => p.category && set.add(p.category));
    return Array.from(set);
  }, [products]);

  const shown = useMemo(() => {
    const q = query.trim().toLocaleLowerCase("tr");
    return q ? products.filter((p) => `${p.name} ${p.category}`.toLocaleLowerCase("tr").includes(q)) : products;
  }, [products, query]);

  const set = (k: keyof typeof EMPTY, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const price = Number(form.price.replace(",", "."));
    if (!form.name.trim()) return toast("Ürün adını yazın", "error");
    if (!form.category.trim()) return toast("Bir kategori seçin veya yazın", "error");
    if (!form.price || !Number.isFinite(price) || price < 0) return toast("Geçerli bir fiyat girin", "error");
    if (url && !validUrl) return toast("Görsel bağlantısı http:// veya https:// ile başlamalı", "error");

    start(async () => {
      const res = await addProduct({ ...form, price });
      if (!res.ok) return toast(res.error, "error");
      setProducts((p) => [res.data, ...p]);
      setForm({ ...EMPTY, category: form.category }); // kategori kalsın, arka arkaya ekleme hızlansın
      setImgStatus("idle");
      toast("Ürün eklendi 🌸");
    });
  };

  const loadStarter = () =>
    start(async () => {
      const res = await addStarterProducts();
      if (!res.ok) return toast(res.error, "error");
      setProducts(res.data);
      setFormOpen(false);
      toast(`${res.data.length} örnek ürün eklendi. Fiyatları kendinize göre düzenleyin.`);
    });

  const patch = async (id: string, change: Partial<Pick<Product, "price" | "in_stock">>, okMsg?: string) => {
    const before = products.find((p) => p.id === id);
    if (!before) return;
    setProducts((list) => list.map((p) => (p.id === id ? { ...p, ...change } : p)));
    const res = await updateProduct(id, change);
    if (!res.ok) {
      setProducts((list) => list.map((p) => (p.id === id ? before : p)));
      toast(res.error, "error");
    } else if (okMsg) toast(okMsg);
  };

  const remove = async (id: string) => {
    const before = products;
    setProducts((l) => l.filter((p) => p.id !== id));
    const res = await deleteProduct(id);
    if (!res.ok) {
      setProducts(before);
      toast(res.error, "error");
    } else toast("Ürün silindi");
  };

  return (
    <div className="space-y-4">
      {/* HIZLI ÜRÜN EKLEME */}
      <section className="overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-sm">
        <button
          type="button"
          onClick={() => setFormOpen((o) => !o)}
          className="flex w-full items-center justify-between px-5 py-4 text-left"
        >
          <span className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-brand-900 text-gold-400">
              <Plus size={22} className={cn("transition", formOpen && "rotate-45")} />
            </span>
            <span>
              <span className="block font-bold text-brand-900">Yeni Ürün Ekle</span>
              <span className="block text-xs text-stone-500">Görsel linkini yapıştır, fiyatı yaz, bitti</span>
            </span>
          </span>
        </button>

        {formOpen && (
          <form onSubmit={submit} className="animate-fade-in space-y-4 border-t border-stone-100 p-5">
            {/* Hazır şablonlar */}
            <div>
              <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-stone-500">
                <Wand2 size={14} /> Hazır şablon (tek tıkla doldur)
              </p>
              <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
                {PRODUCT_TEMPLATES.map((t) => (
                  <button
                    key={t.name}
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, name: t.name, category: t.category, description: t.description }))}
                    className="shrink-0 rounded-full border border-stone-200 bg-stone-50 px-3.5 py-2 text-sm font-medium text-stone-700 transition hover:border-brand-700 hover:bg-brand-50 active:scale-95"
                  >
                    {t.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Görsel URL + canlı önizleme */}
            <div>
              <label className="label" htmlFor="img">
                Görsel Bağlantısı (URL)
              </label>
              <input
                id="img"
                className="field"
                value={form.image_url}
                onChange={(e) => {
                  set("image_url", e.target.value);
                  setImgStatus("idle");
                }}
                placeholder="Google'da bulduğun görsele sağ tıkla → 'Resim adresini kopyala' → buraya yapıştır"
                inputMode="url"
                autoCapitalize="none"
                autoCorrect="off"
              />
              <div
                className={cn(
                  "mt-3 flex h-44 items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed bg-stone-50 transition",
                  validUrl && imgStatus === "ok" ? "border-emerald-300" : imgStatus === "error" ? "border-red-300" : "border-stone-200"
                )}
              >
                {validUrl ? (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      key={url}
                      src={url}
                      alt="Önizleme"
                      referrerPolicy="no-referrer"
                      onLoad={() => setImgStatus("ok")}
                      onError={() => setImgStatus("error")}
                      className={cn("h-full w-full object-contain", imgStatus === "error" && "hidden")}
                    />
                    {imgStatus === "error" && (
                      <div className="px-4 text-center text-sm text-red-500">
                        <ImageOff className="mx-auto mb-1" />
                        Görsel yüklenemedi. Linkin bir resim dosyasına ait olduğundan emin olun.
                      </div>
                    )}
                  </>
                ) : (
                  <div className="text-center text-sm text-stone-400">
                    <Sparkles className="mx-auto mb-1" />
                    Önizleme burada görünecek
                  </div>
                )}
              </div>
            </div>

            <div>
              <label className="label" htmlFor="pname">
                Ürün Adı
              </label>
              <input id="pname" className="field" value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="Örn: Kırmızı Gül Buketi" maxLength={120} />
            </div>

            <div>
              <label className="label" htmlFor="pcat">
                Kategori
              </label>
              <input
                id="pcat"
                className="field"
                value={form.category}
                onChange={(e) => set("category", e.target.value)}
                placeholder="Seç ya da yaz…"
                maxLength={40}
              />
              <div className="no-scrollbar mt-2 flex gap-2 overflow-x-auto pb-1">
                {categories.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => set("category", c)}
                    className={cn(
                      "shrink-0 rounded-full border px-3.5 py-1.5 text-sm transition",
                      form.category === c ? "border-brand-900 bg-brand-900 text-white" : "border-stone-200 bg-white text-stone-600 hover:border-stone-400"
                    )}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="label" htmlFor="pprice">
                Fiyat (₺)
              </label>
              <div className="relative">
                <input
                  id="pprice"
                  className="field pr-12 text-lg font-semibold"
                  value={form.price}
                  onChange={(e) => set("price", e.target.value.replace(/[^\d.,]/g, ""))}
                  placeholder="850"
                  inputMode="decimal"
                />
                <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-lg font-semibold text-stone-400">₺</span>
              </div>
            </div>

            <div>
              <label className="label" htmlFor="pdesc">
                Kısa Açıklama <span className="font-normal text-stone-400">(opsiyonel)</span>
              </label>
              <textarea
                id="pdesc"
                className="field resize-none"
                rows={2}
                value={form.description}
                onChange={(e) => set("description", e.target.value)}
                placeholder="Örn: 21 adet kırmızı gül, özel ambalajlı"
                maxLength={500}
              />
            </div>

            <button type="submit" disabled={pending} className="btn-primary w-full py-3.5 text-lg">
              {pending ? <Loader2 className="animate-spin" /> : <Check />} Ürünü Ekle
            </button>
          </form>
        )}
      </section>

      {/* ÜRÜN LİSTESİ */}
      <section>
        <div className="mb-3 flex items-center justify-between px-1">
          <h2 className="font-serif text-lg font-bold text-brand-900">
            Ürünlerim <span className="text-stone-400">({products.length})</span>
          </h2>
        </div>

        {products.length > 6 && (
          <div className="relative mb-3">
            <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-stone-400" />
            <input className="field pl-11" placeholder="Ürün ara…" value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
        )}

        {products.length === 0 ? (
          <div className="rounded-3xl border-2 border-dashed border-stone-300 bg-white/60 p-8 text-center">
            <Sparkles className="mx-auto mb-2 text-gold-500" />
            <p className="font-semibold text-stone-700">Henüz ürün yok</p>
            <p className="mx-auto mt-1 max-w-xs text-sm text-stone-500">Yukarıdan ilk ürününü ekle ya da örnek ürünlerle hemen başla, sonra düzenle.</p>
            <button onClick={loadStarter} disabled={pending} className="btn-gold mt-5">
              {pending ? <Loader2 className="animate-spin" /> : <Sparkles size={18} />} Örnek Ürünlerle Başla
            </button>
          </div>
        ) : (
          <ul className="space-y-3">
            {shown.map((p) => (
              <ProductRow key={p.id} p={p} onPatch={patch} onDelete={remove} />
            ))}
            {shown.length === 0 && <li className="py-8 text-center text-stone-400">Sonuç bulunamadı.</li>}
          </ul>
        )}
      </section>
    </div>
  );
}

function ProductRow({
  p,
  onPatch,
  onDelete,
}: {
  p: Product;
  onPatch: (id: string, change: Partial<Pick<Product, "price" | "in_stock">>, okMsg?: string) => void;
  onDelete: (id: string) => void;
}) {
  const [price, setPrice] = useState(String(Number(p.price)));
  const [confirm, setConfirm] = useState(false);

  const savePrice = () => {
    const n = Number(price.replace(",", "."));
    if (!Number.isFinite(n) || n < 0) {
      setPrice(String(Number(p.price)));
      return;
    }
    if (n !== Number(p.price)) onPatch(p.id, { price: n }, `Fiyat güncellendi: ${formatPrice(n)}`);
  };

  return (
    <li className={cn("flex gap-3 rounded-3xl border border-stone-200 bg-white p-3 shadow-sm transition", !p.in_stock && "bg-stone-50")}>
      <ProductImage src={p.image_url} alt={p.name} className={cn("h-24 w-24 shrink-0 rounded-2xl", !p.in_stock && "opacity-50 grayscale")} iconSize={26} />
      <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="line-clamp-2 font-semibold leading-snug text-stone-900">{p.name}</p>
            <span className="mt-1 inline-block rounded-full bg-brand-50 px-2.5 py-0.5 text-[11px] font-semibold text-brand-800">{p.category}</span>
          </div>
          <button
            onClick={() => {
              if (confirm) onDelete(p.id);
              else {
                setConfirm(true);
                setTimeout(() => setConfirm(false), 3000);
              }
            }}
            className={cn(
              "flex shrink-0 items-center gap-1 rounded-full text-sm font-semibold transition",
              confirm ? "bg-red-500 px-3 py-1.5 text-white" : "p-2 text-stone-400 hover:bg-red-50 hover:text-red-500"
            )}
            aria-label="Ürünü sil"
          >
            {confirm ? "Emin misin? Sil" : <Trash2 size={18} />}
          </button>
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="relative w-28">
            <input
              value={price}
              onChange={(e) => setPrice(e.target.value.replace(/[^\d.,]/g, ""))}
              onBlur={savePrice}
              onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
              inputMode="decimal"
              aria-label="Fiyat"
              className="w-full rounded-xl border border-stone-200 bg-stone-50 py-2 pl-3 pr-8 text-base font-bold text-brand-900 outline-none focus:border-brand-700 focus:bg-white"
            />
            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-stone-400">₺</span>
          </div>
          <label className="flex items-center gap-2">
            <span className={cn("text-xs font-semibold", p.in_stock ? "text-emerald-600" : "text-red-500")}>
              {p.in_stock ? "Stokta Var" : "Tükendi"}
            </span>
            <Switch
              size="sm"
              checked={p.in_stock}
              onChange={(v) => onPatch(p.id, { in_stock: v }, v ? "Stokta var olarak işaretlendi" : "Tükendi olarak işaretlendi")}
              label="Stok durumu"
            />
          </label>
        </div>
      </div>
    </li>
  );
}
