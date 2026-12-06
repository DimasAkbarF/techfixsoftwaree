"use client";

import * as React from "react";
import type { AdminDashboardSummary } from "@/lib/admin-data";
import type { LeadStatusKey } from "@/lib/lead-status";
import { DashboardHeaderBar } from "./dashboard-header-bar";
import { DashboardSectionCards } from "./dashboard-section-cards";
import { DashboardPipelineStrip } from "./dashboard-pipeline-strip";
import { DashboardAreaChart } from "./dashboard-area-chart";
import { DashboardDataTable } from "./dashboard-data-table";

export type DashboardStageFilter = "ALL" | "COLD" | "UNPAID" | LeadStatusKey;

export function DashboardWorkspace({
  data,
  sameAsConfigured,
}: {
  data: AdminDashboardSummary;
  sameAsConfigured: boolean;
}) {
  const [stageFilter, setStageFilter] = React.useState<DashboardStageFilter>("ALL");
  const tableRef = React.useRef<HTMLDivElement>(null);

  const handleSelectFilter = (next: DashboardStageFilter) => {
    setStageFilter(next);
    if (next !== "ALL") {
      tableRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  };

  return (
    <div className="space-y-5">
      <DashboardHeaderBar
        dueLeadsCount={data.dueLeadsCount}
        coldLeadsCount={data.coldLeadsCount}
        unpaidSummary={data.unpaidSummary}
        unreadChatsCount={data.unreadChatsCount}
        activeFilter={stageFilter}
        onSelectFilter={handleSelectFilter}
      />

      <DashboardSectionCards
        revenue30d={data.revenue30d}
        revenuePrev30d={data.revenuePrev30d}
        avgTicketSize={data.avgTicketSize}
        pipelineValue={data.pipelineValue}
        negotiatingValue={data.negotiatingValue}
        scheduledValue={data.scheduledValue}
        negotiatingCount={data.negotiatingCount}
        analysingCount={data.analysingCount}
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

      <DashboardPipelineStrip
        stageCounts={data.stageCounts as Record<LeadStatusKey, number>}
        stageValues={data.stageValues as Record<LeadStatusKey, number>}
        activeFilter={stageFilter}
        onSelectFilter={handleSelectFilter}
      />

      <div ref={tableRef}>
        <DashboardDataTable
          leads={data.recentLeads}
          dueLeadsCount={data.dueLeadsCount}
          openChats={data.recentOpenChats}
          unreadChatsCount={data.unreadChatsCount}
          topServices={data.topServices}
          stageFilter={stageFilter}
          onStageFilterChange={setStageFilter}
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

      <DashboardAreaChart series90d={data.dailySeries90d} />
    </div>
  );
}
