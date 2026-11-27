import Link from "next/link";
import { DatabaseZap } from "lucide-react";

/** Supabase ayarları / SQL kurulumu eksikse 500 yerine gösterilen açıklayıcı ekran. */
export function SetupNotice({ message }: { message: string }) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-[#FAF8F5] px-6 text-center">
      <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-brand-900 text-gold-400">
        <DatabaseZap size={30} />
      </div>
      <h1 className="font-serif text-2xl font-bold text-brand-900">Kurulum tamamlanmamış</h1>
      <p className="mt-3 max-w-md text-sm text-stone-600">{message}</p>
      <Link href="/" className="mt-6 text-sm font-medium text-brand-800 underline">
        Ana sayfa
      </Link>
    </main>
  );
}
