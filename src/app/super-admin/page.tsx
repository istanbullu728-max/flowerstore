import type { Metadata } from "next";
import { adminList, explain } from "@/lib/db";
import { getAdminToken } from "@/lib/session";
import { AdminLogin } from "@/components/admin/AdminLogin";
import { AdminDashboard } from "@/components/admin/AdminDashboard";
import { SetupNotice } from "@/components/SetupNotice";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Super Admin — ÇiçekVitrin", robots: { index: false, follow: false } };

export default async function SuperAdminPage() {
  const token = await getAdminToken();
  if (!token) return <AdminLogin />;

  let data;
  try {
    data = await adminList(token);
  } catch (e) {
    return <SetupNotice message={explain(e)} />;
  }
  if (!data) return <AdminLogin />;

  return <AdminDashboard shops={data.shops} productCount={data.counts} />;
}
