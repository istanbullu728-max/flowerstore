"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Clock, Eye, EyeOff, Flower2, ImagePlus, KeyRound, Loader2, LogOut, MapPin, Phone, Save, Store, Trash2, Upload } from "lucide-react";
import type { Shop } from "@/lib/types";
import { changePin, updateSettings, uploadLogo } from "@/app/actions/shop";
import { logoutShop } from "@/app/actions/auth";
import { useToast } from "@/components/ui/Toast";
import { Switch } from "@/components/ui/Switch";
import { cn, formatPhone, isHttpUrl } from "@/lib/utils";

const HOURS_PRESETS = ["Her Gün 09:00 - 20:00", "Her Gün 08:30 - 22:00", "Hafta İçi 09:00 - 19:00", "Her Gün 08:00 - 23:00"];

export function SettingsTab({ shop, setShop }: { shop: Shop; setShop: React.Dispatch<React.SetStateAction<Shop>> }) {
  const router = useRouter();
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [pending, start] = useTransition();
  const [uploading, setUploading] = useState(false);

  const initial = {
    shop_name: shop.shop_name,
    phone: formatPhone(shop.phone),
    address: shop.address,
    working_hours: shop.working_hours,
    is_published: shop.is_published,
    logo_url: shop.logo_url ?? "",
  };
  const [saved, setSaved] = useState(initial);
  const [f, setF] = useState(initial);
  const dirty = JSON.stringify(f) !== JSON.stringify(saved);
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((s) => ({ ...s, [k]: v }));

  const [pinForm, setPinForm] = useState({ current: "", next: "" });
  const [showPin, setShowPin] = useState(false);
  const [pinPending, startPin] = useTransition();

  const save = () =>
    start(async () => {
      const res = await updateSettings({ ...f, logo_url: f.logo_url.trim() || null });
      if (!res.ok) return toast(res.error, "error");
      setShop(res.data);
      const next = { ...f, phone: formatPhone(res.data.phone) };
      setF(next);
      setSaved(next);
      toast("Ayarlar kaydedildi ✓");
      router.refresh();
    });

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    const fd = new FormData();
    fd.append("file", file);
    const res = await uploadLogo(fd);
    setUploading(false);
    if (fileRef.current) fileRef.current.value = "";
    if (!res.ok) return toast(res.error, "error");
    set("logo_url", res.data.url);
    toast("Logo yüklendi. Kaydet'e basmayı unutma.");
  };

  const submitPin = (e: React.FormEvent) => {
    e.preventDefault();
    startPin(async () => {
      const res = await changePin(pinForm);
      if (!res.ok) return toast(res.error, "error");
      setPinForm({ current: "", next: "" });
      toast("PIN değiştirildi 🔒");
    });
  };

  const logoOk = f.logo_url && (isHttpUrl(f.logo_url) || f.logo_url.startsWith("/api/uploads/"));

  return (
    <div className="space-y-4">
      {/* Logo */}
      <section className="rounded-3xl border border-stone-200 bg-white p-5 shadow-sm">
        <h3 className="mb-4 font-bold text-brand-900">Logo</h3>
        <div className="flex items-center gap-4">
          <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-dashed border-stone-300 bg-stone-50">
            {logoOk ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={f.logo_url} alt="Logo" referrerPolicy="no-referrer" className="h-full w-full object-cover" />
            ) : (
              <Flower2 className="text-stone-300" size={32} />
            )}
          </div>
          <div className="flex flex-1 flex-col gap-2">
            <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml" hidden onChange={(e) => onFile(e.target.files?.[0])} />
            <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading} className="btn-ghost py-2.5 text-sm">
              {uploading ? <Loader2 className="animate-spin" size={18} /> : <Upload size={18} />} Dosyadan Yükle
            </button>
            {f.logo_url && (
              <button type="button" onClick={() => set("logo_url", "")} className="flex items-center justify-center gap-1.5 text-sm font-medium text-red-500">
                <Trash2 size={15} /> Logoyu kaldır
              </button>
            )}
          </div>
        </div>
        <div className="mt-4">
          <label className="label" htmlFor="logourl">
            <span className="inline-flex items-center gap-1.5">
              <ImagePlus size={15} /> veya Logo Bağlantısı (URL)
            </span>
          </label>
          <input id="logourl" className="field" value={f.logo_url} onChange={(e) => set("logo_url", e.target.value)} placeholder="https://..." inputMode="url" autoCapitalize="none" />
        </div>
      </section>

      {/* Bilgiler */}
      <section className="space-y-4 rounded-3xl border border-stone-200 bg-white p-5 shadow-sm">
        <h3 className="font-bold text-brand-900">İşletme Bilgileri</h3>

        <div>
          <label className="label" htmlFor="sname">
            <span className="inline-flex items-center gap-1.5"><Store size={15} /> İşletme Adı</span>
          </label>
          <input id="sname" className="field" value={f.shop_name} onChange={(e) => set("shop_name", e.target.value)} maxLength={60} />
        </div>

        <div>
          <label className="label" htmlFor="sphone">
            <span className="inline-flex items-center gap-1.5"><Phone size={15} /> WhatsApp Sipariş Telefonu</span>
          </label>
          <input id="sphone" className="field" value={f.phone} onChange={(e) => set("phone", e.target.value)} inputMode="tel" placeholder="0555 123 45 67" />
          <p className="mt-1.5 text-xs text-stone-400">Müşteri siparişleri bu numaranın WhatsApp'ına gelir. Giriş için de bu numara kullanılır.</p>
        </div>

        <div>
          <label className="label" htmlFor="saddr">
            <span className="inline-flex items-center gap-1.5"><MapPin size={15} /> Açık Adres</span>
          </label>
          <textarea id="saddr" className="field resize-none" rows={2} value={f.address} onChange={(e) => set("address", e.target.value)} placeholder="Mahalle, cadde, no, ilçe / il" maxLength={300} />
        </div>

        <div>
          <label className="label" htmlFor="shours">
            <span className="inline-flex items-center gap-1.5"><Clock size={15} /> Çalışma Saatleri</span>
          </label>
          <input id="shours" className="field" value={f.working_hours} onChange={(e) => set("working_hours", e.target.value)} placeholder="Her Gün 08:30 - 22:00" maxLength={80} />
          <div className="no-scrollbar mt-2 flex gap-2 overflow-x-auto pb-1">
            {HOURS_PRESETS.map((h) => (
              <button
                key={h}
                type="button"
                onClick={() => set("working_hours", h)}
                className={cn(
                  "shrink-0 rounded-full border px-3.5 py-1.5 text-sm transition",
                  f.working_hours === h ? "border-brand-900 bg-brand-900 text-white" : "border-stone-200 text-stone-600 hover:border-stone-400"
                )}
              >
                {h}
              </button>
            ))}
          </div>
          <p className="mt-1.5 text-xs text-stone-400">"08:30 - 22:00" biçiminde yazarsan vitrinde otomatik <b>Açık / Kapalı</b> rozeti görünür.</p>
        </div>

        <div className="flex items-center justify-between gap-4 rounded-2xl bg-stone-50 p-4">
          <div>
            <p className="font-semibold text-stone-900">Mağaza {f.is_published ? "Yayında" : "Kapalı"}</p>
            <p className="text-sm text-stone-500">{f.is_published ? "Müşteriler mağazanı görebilir." : "Mağaza ziyaretçilere kapalı görünür."}</p>
          </div>
          <Switch checked={f.is_published} onChange={(v) => set("is_published", v)} label="Mağaza yayında" />
        </div>
      </section>

      {/* PIN */}
      <section className="rounded-3xl border border-stone-200 bg-white p-5 shadow-sm">
        <h3 className="mb-4 flex items-center gap-2 font-bold text-brand-900">
          <KeyRound size={18} /> PIN Değiştir
        </h3>
        <form onSubmit={submitPin} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <input
              className="field text-center tracking-[0.4em]"
              type={showPin ? "text" : "password"}
              inputMode="numeric"
              maxLength={4}
              placeholder="Mevcut"
              value={pinForm.current}
              onChange={(e) => setPinForm((s) => ({ ...s, current: e.target.value.replace(/\D/g, "") }))}
              aria-label="Mevcut PIN"
            />
            <input
              className="field text-center tracking-[0.4em]"
              type={showPin ? "text" : "password"}
              inputMode="numeric"
              maxLength={4}
              placeholder="Yeni"
              value={pinForm.next}
              onChange={(e) => setPinForm((s) => ({ ...s, next: e.target.value.replace(/\D/g, "") }))}
              aria-label="Yeni PIN"
            />
          </div>
          <div className="flex items-center justify-between">
            <button type="button" onClick={() => setShowPin((s) => !s)} className="flex items-center gap-1.5 text-sm text-stone-500">
              {showPin ? <EyeOff size={16} /> : <Eye size={16} />} {showPin ? "Gizle" : "Göster"}
            </button>
            <button type="submit" disabled={pinPending || pinForm.current.length !== 4 || pinForm.next.length !== 4} className="btn-ghost py-2.5 text-sm">
              {pinPending && <Loader2 size={16} className="animate-spin" />} PIN'i Güncelle
            </button>
          </div>
        </form>
      </section>

      <button
        onClick={async () => {
          await logoutShop();
          router.push("/");
          router.refresh();
        }}
        className="flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-sm font-semibold text-stone-500 hover:bg-white"
      >
        <LogOut size={17} /> Çıkış Yap
      </button>

      {/* Yapışkan kaydet çubuğu */}
      <div
        className={cn(
          "pb-safe fixed inset-x-0 bottom-[68px] z-30 px-4 transition-all md:bottom-4",
          dirty ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-6 opacity-0"
        )}
      >
        <button onClick={save} disabled={pending} className="btn-gold mx-auto w-full max-w-3xl py-4 text-lg shadow-2xl">
          {pending ? <Loader2 className="animate-spin" /> : <Save />} Değişiklikleri Kaydet
        </button>
      </div>
    </div>
  );
}
