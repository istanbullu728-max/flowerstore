import type { Metadata } from "next";
import { db } from "@/lib/supabase";
import { isAdminSession } from "@/lib/session";
import { SHOP_COLUMNS, type Shop } from "@/lib/types";
import { AdminLogin } from "@/components/admin/AdminLogin";
import { AdminDashboard } from "@/components/admin/AdminDashboard";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Super Admin — ÇiçekVitrin", robots: { index: false, follow: false } };

export default async function SuperAdminPage() {
  if (!(await isAdminSession())) return <AdminLogin />;

  const { data: shops } = await db().from("shops").select(SHOP_COLUMNS).order("created_at", { ascending: false });
  const { data: counts } = await db().from("products").select("shop_id");

  const productCount: Record<string, number> = {};
  (counts ?? []).forEach((r: { shop_id: string }) => {
    productCount[r.shop_id] = (productCount[r.shop_id] ?? 0) + 1;
  });

  return <AdminDashboard shops={(shops ?? []) as unknown as Shop[]} productCount={productCount} />;
}
