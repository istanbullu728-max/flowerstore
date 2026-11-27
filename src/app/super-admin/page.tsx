import type { Metadata } from "next";
import { getStore } from "@/lib/store";
import { isAdminSession } from "@/lib/session";
import { usingDevAdminPassword } from "@/lib/admin-config";
import { AdminLogin } from "@/components/admin/AdminLogin";
import { AdminDashboard } from "@/components/admin/AdminDashboard";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Super Admin — ÇiçekVitrin", robots: { index: false, follow: false } };

export default async function SuperAdminPage() {
  if (!(await isAdminSession())) return <AdminLogin devHint={usingDevAdminPassword()} />;

  const store = getStore();
  const [shops, productCount] = await Promise.all([store.listShops(), store.productCounts()]);
  return <AdminDashboard shops={shops} productCount={productCount} localMode={store.mode === "local"} />;
}
