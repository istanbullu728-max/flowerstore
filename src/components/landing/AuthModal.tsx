"use client";

import { createContext, useCallback, useContext, useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2, Lock, Phone, Store, X } from "lucide-react";
import { loginShop, registerShop } from "@/app/actions/auth";
import { cn, slugify } from "@/lib/utils";

type Mode = "register" | "login";

const Ctx = createContext<{ open: (m?: Mode) => void }>({ open: () => {} });
export const useAuthModal = () => useContext(Ctx);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = useState<Mode | null>(null);
  const open = useCallback((m: Mode = "register") => setMode(m), []);
  return (
    <Ctx.Provider value={{ open }}>
      {children}
      {mode && <AuthModal mode={mode} setMode={setMode} onClose={() => setMode(null)} />}
    </Ctx.Provider>
  );
}

export function OpenAuthButton({
  mode = "register",
  className,
  children,
}: {
  mode?: Mode;
  className?: string;
  children: React.ReactNode;
}) {
  const { open } = useAuthModal();
  return (
    <button type="button" onClick={() => open(mode)} className={className}>
      {children}
    </button>
  );
}

function AuthModal({ mode, setMode, onClose }: { mode: Mode; setMode: (m: Mode) => void; onClose: () => void }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [shopName, setShopName] = useState("");
  const [phone, setPhone] = useState("");
  const [pin, setPin] = useState("");
  const [showPin, setShowPin] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    start(async () => {
      try {
        const res =
          mode === "register" ? await registerShop({ shopName, phone, pin }) : await loginShop({ phone, pin });
        if (res.ok) {
          router.push("/panel");
          router.refresh();
        } else {
          setError(res.error);
        }
      } catch (err) {
        console.error(err);
        setError(
          `Sunucuya ulaşılamadı. Sayfayı yenileyip (Ctrl+F5) tekrar deneyin. ${err instanceof Error ? `(${err.message.slice(0, 120)})` : ""}`
        );
      }
    });
  };

  const slugPreview = shopName.trim() ? slugify(shopName) : "magaza-adin";

  return (
    <div className="fixed inset-0 z-[90] flex items-end justify-center sm:items-center sm:p-4">
      <div className="absolute inset-0 animate-fade-in bg-brand-950/70 backdrop-blur-sm" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        className="relative max-h-[96dvh] w-full max-w-md animate-slide-in-up overflow-y-auto rounded-t-3xl bg-white p-6 shadow-2xl sm:animate-scale-in sm:rounded-3xl"
      >
        <button onClick={onClose} className="absolute right-4 top-4 rounded-full p-2 text-stone-400 hover:bg-stone-100" aria-label="Kapat">
          <X size={20} />
        </button>

        <div className="mb-5 mt-1 flex rounded-2xl bg-stone-100 p-1">
          {(["register", "login"] as Mode[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                setMode(m);
                setError("");
              }}
              className={cn(
                "flex-1 rounded-xl py-2.5 text-sm font-semibold transition",
                mode === m ? "bg-white text-brand-900 shadow" : "text-stone-500"
              )}
            >
              {m === "register" ? "Ücretsiz Dene" : "Zaten Mağazam Var"}
            </button>
          ))}
        </div>

        <h2 className="font-serif text-2xl font-bold text-brand-900">
          {mode === "register" ? "Mağazanı 1 dakikada aç" : "Tekrar hoş geldin"}
        </h2>
        <p className="mt-1 text-sm text-stone-500">
          {mode === "register"
            ? "E-posta yok, karmaşık form yok. 7 gün ücretsiz, kredi kartı gerekmez."
            : "Telefon numaran ve 4 haneli PIN'in ile giriş yap."}
        </p>

        <form onSubmit={submit} className="mt-5 space-y-4">
          {mode === "register" && (
            <div>
              <label className="label" htmlFor="shopName">
                Mağaza Adı
              </label>
              <div className="relative">
                <Store size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
                <input
                  id="shopName"
                  className="field pl-11"
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                  placeholder="Örn: Gül Çiçekçilik"
                  maxLength={60}
                  required
                  autoFocus
                />
              </div>
              <p className="mt-1.5 truncate text-xs text-stone-400">
                Mağaza adresin: <span className="font-medium text-brand-800">/{slugPreview}</span>
              </p>
            </div>
          )}

          <div>
            <label className="label" htmlFor="phone">
              Telefon Numarası (WhatsApp)
            </label>
            <div className="relative">
              <Phone size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
              <input
                id="phone"
                className="field pl-11"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0555 123 45 67"
                inputMode="tel"
                autoComplete="tel"
                required
                autoFocus={mode === "login"}
              />
            </div>
            {mode === "register" && <p className="mt-1.5 text-xs text-stone-400">Siparişler bu numaranın WhatsApp'ına düşer.</p>}
          </div>

          <div>
            <label className="label" htmlFor="pin">
              {mode === "register" ? "4 Haneli PIN Belirle" : "4 Haneli PIN"}
            </label>
            <div className="relative">
              <Lock size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
              <input
                id="pin"
                className="field pl-11 pr-12 tracking-[0.4em]"
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
                placeholder="••••"
                type={showPin ? "text" : "password"}
                inputMode="numeric"
                autoComplete={mode === "register" ? "new-password" : "current-password"}
                pattern="\d{4}"
                maxLength={4}
                required
              />
              <button
                type="button"
                onClick={() => setShowPin((s) => !s)}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-stone-400 hover:text-stone-600"
                aria-label="PIN'i göster/gizle"
              >
                {showPin ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {error && (
            <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </p>
          )}

          <button type="submit" disabled={pending} className="btn-primary w-full py-3.5">
            {pending ? <Loader2 className="animate-spin" size={20} /> : null}
            {mode === "register" ? "Mağazamı Oluştur — Ücretsiz" : "Giriş Yap"}
          </button>
        </form>
      </div>
    </div>
  );
}
