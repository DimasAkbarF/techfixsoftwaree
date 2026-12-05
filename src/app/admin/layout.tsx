import * as React from "react";
import { getAdminSession } from "@/lib/admin-auth";
import { getCachedAdminShellMeta, type AdminShellMeta } from "@/lib/admin-data";
import { AdminShell } from "@/components/admin/admin-shell";

const EMPTY_META: AdminShellMeta = {
  dueLeadsCount: 0,
  inquiriesCount: 0,
  autoCaptured24h: 0,
  waWebhookConfigured: false,
  unreadChatsCount: 0,
  openChatsCount: 0,
  activeServicesCount: 0,
  articlesCount: 0,
  services: [],
};

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getAdminSession().catch(() => null);
  const meta = session?.user ? await getCachedAdminShellMeta() : EMPTY_META;

  return <AdminShell meta={meta}>{children}</AdminShell>;
}
