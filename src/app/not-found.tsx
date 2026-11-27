import Link from "next/link";
import { Flower2 } from "lucide-react";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-[#FAF8F5] px-6 text-center">
      <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-brand-900 text-gold-400">
        <Flower2 size={30} />
      </div>
      <h1 className="font-serif text-3xl font-bold text-brand-900">Sayfa bulunamadı</h1>
      <p className="mt-3 max-w-sm text-stone-600">Aradığınız mağaza kaldırılmış ya da adres yanlış yazılmış olabilir.</p>
      <Link href="/" className="btn-primary mt-6">
        Ana sayfaya dön
      </Link>
    </main>
  );
}
