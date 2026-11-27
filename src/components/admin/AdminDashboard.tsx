"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CalendarPlus, ExternalLink, EyeOff, KeyRound, LogOut, MessageCircle, Search, Trash2 } from "lucide-react";
import type { Shop, ShopStatus } from "@/lib/types";
import {
  adminDeleteShop,
  adminExtendTrial,
  adminLogout,
  adminResetPin,
  adminSetPublished,
  adminSetStatus,
} from "@/app/actions/admin";
import { Brand } from "@/components/Brand";
import { useToast } from "@/components/ui/Toast";
import { cn, effectiveStatus, formatPhone, trialDaysLeft } from "@/lib/utils";

const STATUS_STYLE: Record<ShopStatus, string> = {
  trial: "bg-amber-100 text-amber-800",
  active: "bg-emerald-100 text-emerald-800",
  expired: "bg-red-100 text-red-700",
};
const STATUS_LABEL: Record<ShopStatus, string> = { trial: "Deneme", active: "Aktif", expired: "Süresi Doldu" };

export function AdminDashboard({
  shops,
  productCount,
  localMode = false,
}: {
  shops: Shop[];
  productCount: Record<string, number>;
  localMode?: boolean;
}) {
  const router = useRouter();
  const toast = useToast();
  const [, start] = useTransition();
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"all" | ShopStatus>("all");

  const stats = useMemo(() => {
    const s = { total: shops.length, trial: 0, active: 0, expired: 0 };
    shops.forEach((x) => (s[effectiveStatus(x)] += 1));
    return s;
  }, [shops]);

  const list = useMemo(() => {
    const term = q.trim().toLocaleLowerCase("tr");
    return shops.filter((s) => {
      if (filter !== "all" && effectiveStatus(s) !== filter) return false;
      return !term || `${s.shop_name} ${s.slug} ${s.phone}`.toLocaleLowerCase("tr").includes(term);
    });
  }, [shops, q, filter]);

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, ok: string) =>
    start(async () => {
      const r = await fn();
      if (!r.ok) return toast(r.error ?? "Hata", "error");
      toast(ok);
      router.refresh();
    });

  return (
    <div className="min-h-dvh bg-[#F6F3EE]">
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3">
            <Brand />
            <span className="rounded-full bg-brand-900 px-2.5 py-0.5 text-xs font-bold text-white">Super Admin</span>
          </div>
          <button
            onClick={async () => {
              await adminLogout();
              router.refresh();
            }}
            className="flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-medium text-stone-500 hover:bg-stone-100"
          >
            <LogOut size={16} /> Çıkış
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-5 px-4 py-6">
        {localMode && (
          <p className="rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
            Yerel mod: veriler bu bilgisayardaki <code className="font-semibold">data/db.json</code> dosyasında saklanıyor. Canlıya çıkarken Supabase anahtarlarını ekleyin.
          </p>
        )}
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {[
            { k: "all", label: "Toplam Mağaza", v: stats.total, c: "text-brand-900" },
            { k: "trial", label: "Deneme", v: stats.trial, c: "text-amber-600" },
            { k: "active", label: "Aktif (Ücretli)", v: stats.active, c: "text-emerald-600" },
            { k: "expired", label: "Süresi Dolan", v: stats.expired, c: "text-red-600" },
          ].map((s) => (
            <button
              key={s.k}
              onClick={() => setFilter(s.k as typeof filter)}
              className={cn(
                "rounded-2xl border bg-white p-4 text-left shadow-sm transition",
                filter === s.k ? "border-brand-900 ring-2 ring-brand-900/10" : "border-stone-200"
              )}
            >
              <p className="text-xs font-medium text-stone-500">{s.label}</p>
              <p className={cn("mt-1 font-serif text-3xl font-bold", s.c)}>{s.v}</p>
            </button>
          ))}
        </div>

        <div className="relative">
          <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-stone-400" />
          <input className="field pl-11" placeholder="Mağaza adı, slug veya telefon ara…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>

        <ul className="space-y-3">
          {list.map((s) => {
            const st = effectiveStatus(s);
            return (
              <li key={s.id} className="rounded-3xl border border-stone-200 bg-white p-4 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-serif text-lg font-bold text-brand-900">{s.shop_name}</p>
                      <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-bold", STATUS_STYLE[st])}>
                        {STATUS_LABEL[st]}
                        {st === "trial" && ` · ${trialDaysLeft(s.trial_ends_at)} gün`}
                      </span>
                      {!s.is_published && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-semibold text-stone-500">
                          <EyeOff size={12} /> Yayında değil
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-sm text-stone-500">
                      /{s.slug} · {formatPhone(s.phone)} · {productCount[s.id] ?? 0} ürün · Kayıt:{" "}
                      {new Date(s.created_at).toLocaleDateString("tr-TR")}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <a href={`/${s.slug}`} target="_blank" rel="noopener" className="rounded-full p-2 text-stone-500 hover:bg-stone-100" aria-label="Mağazayı aç">
                      <ExternalLink size={18} />
                    </a>
                    <a href={`https://wa.me/${s.phone}`} target="_blank" rel="noopener" className="rounded-full p-2 text-emerald-600 hover:bg-emerald-50" aria-label="WhatsApp">
                      <MessageCircle size={18} />
                    </a>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-stone-100 pt-3">
                  <select
                    value={s.status}
                    onChange={(e) => run(() => adminSetStatus(s.id, e.target.value as ShopStatus), "Durum güncellendi")}
                    className="rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm font-medium"
                    aria-label="Durum"
                  >
                    <option value="trial">Deneme</option>
                    <option value="active">Aktif</option>
                    <option value="expired">Süresi Doldu</option>
                  </select>

                  {[7, 30].map((d) => (
                    <button
                      key={d}
                      onClick={() => run(() => adminExtendTrial(s.id, d), `Deneme +${d} gün uzatıldı`)}
                      className="flex items-center gap-1.5 rounded-xl border border-stone-200 px-3 py-2 text-sm font-medium hover:bg-stone-50"
                    >
                      <CalendarPlus size={15} /> +{d} gün
                    </button>
                  ))}

                  <button
                    onClick={() => run(() => adminSetPublished(s.id, !s.is_published), s.is_published ? "Yayından kaldırıldı" : "Yayına alındı")}
                    className="rounded-xl border border-stone-200 px-3 py-2 text-sm font-medium hover:bg-stone-50"
                  >
                    {s.is_published ? "Yayından Kaldır" : "Yayına Al"}
                  </button>

                  <button
                    onClick={() => {
                      const pin = window.prompt(`${s.shop_name} için yeni 4 haneli PIN:`);
                      if (pin) run(() => adminResetPin(s.id, pin.trim()), "PIN sıfırlandı");
                    }}
                    className="flex items-center gap-1.5 rounded-xl border border-stone-200 px-3 py-2 text-sm font-medium hover:bg-stone-50"
                  >
                    <KeyRound size={15} /> PIN Sıfırla
                  </button>

                  <button
                    onClick={() => {
                      if (window.confirm(`"${s.shop_name}" ve tüm ürünleri KALICI olarak silinecek. Emin misiniz?`)) {
                        run(() => adminDeleteShop(s.id), "Mağaza silindi");
                      }
                    }}
                    className="ml-auto flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
                  >
                    <Trash2 size={15} /> Sil
                  </button>
                </div>
              </li>
            );
          })}
          {list.length === 0 && <li className="py-16 text-center text-stone-400">Mağaza bulunamadı.</li>}
        </ul>
      </main>
    </div>
  );
}
