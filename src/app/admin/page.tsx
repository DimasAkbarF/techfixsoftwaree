import * as React from "react";
import { requireAdminSession } from "@/lib/admin-auth";
import { getCachedAdminDashboard } from "@/lib/admin-data";
import { DashboardSectionCards } from "@/components/admin/dashboard-section-cards";
import { DashboardAreaChart } from "@/components/admin/dashboard-area-chart";
import { DashboardDataTable } from "@/components/admin/dashboard-data-table";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  await requireAdminSession();

  const data = await getCachedAdminDashboard();
  const sameAsConfigured = Boolean(process.env.NEXT_PUBLIC_SAME_AS_URLS?.trim());

  return (
    <div className="space-y-5">
      <DashboardSectionCards
        revenue30d={data.revenue30d}
        revenuePrev30d={data.revenuePrev30d}
        avgTicketSize={data.avgTicketSize}
        pipelineValue={data.pipelineValue}
        scheduledCount={data.scheduledCount}
        totalLeads30d={data.funnel30d.total}
        inquiries30d={data.inquiries30d}
        autoCaptured24h={data.autoCaptured24h}
        dueLeadsCount={data.dueLeadsCount}
        newLeadsCount={data.newLeadsCount}
        closingRate30d={data.funnel30d.closingRate}
        doneCount30d={data.funnel30d.doneCount}
        unreadChatsCount={data.unreadChatsCount}
        openChatsCount={data.openChatsCount}
      />

      <DashboardAreaChart series90d={data.dailySeries90d} />

      <DashboardDataTable
        leads={data.recentLeads}
        dueLeadsCount={data.dueLeadsCount}
        openChats={data.recentOpenChats}
        unreadChatsCount={data.unreadChatsCount}
        topServices={data.topServices}
        catalogHealth={{
          activeServicesCount: data.activeServicesCount,
          articlesCount: data.articlesCount,
          draftArticlesCount: data.draftArticlesCount,
          articlesMissingMetaCount: data.articlesMissingMetaCount,
          testimonialsCount: data.testimonialsCount,
          whatsappConfigured: data.whatsappConfigured,
          waWebhookConfigured: data.waWebhookConfigured,
          sameAsConfigured,
        }}
      />
    </div>
  );
}
