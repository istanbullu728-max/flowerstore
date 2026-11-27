import { Flower2 } from "lucide-react";
import Link from "next/link";

export function Brand({ light = false, href = "/" }: { light?: boolean; href?: string }) {
  return (
    <Link href={href} className="inline-flex items-center gap-2">
      <span
        className={`flex h-9 w-9 items-center justify-center rounded-xl ${
          light ? "bg-gold-500 text-brand-950" : "bg-brand-900 text-gold-400"
        }`}
      >
        <Flower2 size={20} />
      </span>
      <span className={`font-serif text-xl font-bold tracking-tight ${light ? "text-white" : "text-brand-900"}`}>
        ÇiçekVitrin
      </span>
    </Link>
  );
}
