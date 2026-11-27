"use client";

import { createContext, useCallback, useContext, useState } from "react";
import { CheckCircle2, AlertCircle } from "lucide-react";

type Kind = "success" | "error";
interface ToastItem {
  id: number;
  msg: string;
  kind: Kind;
}

const Ctx = createContext<(msg: string, kind?: Kind) => void>(() => {});

export const useToast = () => useContext(Ctx);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const push = useCallback((msg: string, kind: Kind = "success") => {
    const id = Date.now() + Math.random();
    setItems((s) => [...s.slice(-2), { id, msg, kind }]);
    setTimeout(() => setItems((s) => s.filter((t) => t.id !== id)), 3200);
  }, []);

  return (
    <Ctx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 top-3 z-[100] flex flex-col items-center gap-2 px-4">
        {items.map((t) => (
          <div
            key={t.id}
            role="status"
            className={`pointer-events-auto flex max-w-sm animate-scale-in items-center gap-2 rounded-2xl px-4 py-3 text-sm font-medium text-white shadow-xl ${
              t.kind === "success" ? "bg-brand-900" : "bg-red-600"
            }`}
          >
            {t.kind === "success" ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
            {t.msg}
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}
