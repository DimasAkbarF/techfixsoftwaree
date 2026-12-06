import * as React from "react";
import { requireAdminSession } from "@/lib/admin-auth";
import { getCachedAdminDashboard } from "@/lib/admin-data";
import { DashboardWorkspace } from "@/components/admin/dashboard-workspace";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  await requireAdminSession();

  const data = await getCachedAdminDashboard();
  const sameAsConfigured = Boolean(process.env.NEXT_PUBLIC_SAME_AS_URLS?.trim());

  return <DashboardWorkspace data={data} sameAsConfigured={sameAsConfigured} />;
}
