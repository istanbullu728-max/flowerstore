"use client";

import { useState } from "react";
import { Flower2 } from "lucide-react";

/** Harici (internetten yapıştırılan) görseller için: hotlink korumasını aşar, bozuksa şık yer tutucu gösterir. */
export function ProductImage({
  src,
  alt,
  className = "",
  iconSize = 36,
}: {
  src?: string | null;
  alt: string;
  className?: string;
  iconSize?: number;
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex items-center justify-center bg-gradient-to-br from-stone-100 to-stone-200 text-stone-300 ${className}`}
        aria-label={alt}
      >
        <Flower2 size={iconSize} />
      </div>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
    />
  );
}
