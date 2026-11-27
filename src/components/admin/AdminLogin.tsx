"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, ShieldCheck } from "lucide-react";
import { adminLogin } from "@/app/actions/admin";

export function AdminLogin({ devHint = false }: { devHint?: boolean }) {
  const router = useRouter();
  const [pw, setPw] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  return (
    <main className="flex min-h-dvh items-center justify-center bg-brand-950 px-5">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setError("");
          start(async () => {
            const res = await adminLogin(pw);
            if (res.ok) router.refresh();
            else setError(res.error);
          });
        }}
        className="w-full max-w-sm space-y-4 rounded-3xl bg-white p-7 shadow-2xl"
      >
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-900 text-gold-400">
            <ShieldCheck />
          </span>
          <div>
            <h1 className="font-serif text-xl font-bold text-brand-900">Super Admin</h1>
            <p className="text-xs text-stone-500">ÇiçekVitrin yönetimi</p>
          </div>
        </div>
        <input
          type="password"
          className="field"
          placeholder="Yönetici şifresi"
          value={pw}
          onChange={(e) => setPw(e.target.value)}
          autoFocus
          autoComplete="current-password"
        />
        {devHint && (
          <p className="rounded-xl bg-amber-50 px-4 py-3 text-xs text-amber-800">
            Geliştirme modu: <b>SUPER_ADMIN_PASSWORD</b> tanımlı değil, geçici şifre: <b>admin1234</b>
          </p>
        )}
        {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
        <button className="btn-primary w-full" disabled={pending || !pw}>
          {pending && <Loader2 className="animate-spin" size={18} />} Giriş
        </button>
      </form>
    </main>
  );
}
