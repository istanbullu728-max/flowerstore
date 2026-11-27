import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/** Kurulum eksikliği (env / SQL) için, kullanıcıya olduğu gibi gösterilebilen hata. */
export class SetupError extends Error {}

let client: SupabaseClient | null = null;

/**
 * Supabase istemcisi (yalnızca anon / publishable anahtar ile).
 * Güvenlik, veritabanındaki RLS + SECURITY DEFINER fonksiyonlarla sağlanır (supabase/schema.sql).
 */
export function supabase(): SupabaseClient {
  if (client) return client;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    throw new SetupError(
      "Supabase ayarları eksik: NEXT_PUBLIC_SUPABASE_URL ve NEXT_PUBLIC_SUPABASE_ANON_KEY tanımlanmalı (.env.local veya Vercel > Settings > Environment Variables)."
    );
  }
  client = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    // Sunucuda hiçbir Supabase isteği önbelleğe alınmasın (panel/vitrin hep taze veri göstersin)
    global: { fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }) },
  });
  return client;
}
