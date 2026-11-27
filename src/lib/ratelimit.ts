import "server-only";
import { headers } from "next/headers";

/**
 * Basit bellek içi hız sınırlayıcı (4 haneli PIN kaba kuvvet saldırısını yavaşlatır).
 * Çok sunuculu ortamda Upstash/Redis ile değiştirilmesi önerilir.
 */
const buckets = new Map<string, { count: number; resetAt: number }>();

export function hit(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || b.resetAt < now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  b.count += 1;
  return b.count <= max;
}

export function clearHits(key: string) {
  buckets.delete(key);
}

export async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "local";
}
