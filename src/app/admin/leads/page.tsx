import * as React from "react";
import { getAdminLeadsPaginated } from "./actions";
import { getCachedAdminServices } from "@/lib/admin-data";
import { getEffectiveQuickTemplates } from "@/lib/quick-templates";
import { LeadsManager } from "./leads-manager";

export const dynamic = "force-dynamic";

export default async function AdminLeadsPage({
  searchParams,
}: {
  searchParams: Promise<{
    page?: string;
    status?: string;
    source?: string;
    q?: string;
    overdue?: string;
    today?: string;
    lead?: string;
  }>;
}) {
  const params = await searchParams;
  const page = Math.max(1, parseInt(params.page || "1", 10) || 1);
  const status = params.status || "ALL";
  const source = params.source || "ALL";
  const q = params.q || "";
  const overdue = params.overdue === "1";
  const today = params.today === "1" && !overdue;
  const leadId = params.lead || undefined;

  const [leadsPage, services, waTemplates] = await Promise.all([
    getAdminLeadsPaginated({
      page,
      perPage: 25,
      status,
      source,
      q,
      overdue,
      today,
      leadId,
    }),
    getCachedAdminServices(),
    getEffectiveQuickTemplates("WHATSAPP"),
  ]);

  return (
    <div className="space-y-6">
      <div className="border-b border-[var(--color-border)] pb-4">
        <h1 className="font-heading text-2xl font-bold tracking-tight text-[var(--color-primary)]">
          Manajemen Leads &amp; Auto-Capture
        </h1>
        <p className="text-sm text-[var(--color-muted)] mt-1">
          Semua klik WhatsApp, Live Chat CS, Diagnosa Cepat, dan Form Konsultasi otomatis masuk ke sini. Kelola status, pembayaran (DP/Lunas), garansi, dan nota digital.
        </p>
      </div>

      <LeadsManager
        initialItems={leadsPage.items}
        pinnedLead={leadsPage.pinnedLead}
        pagination={leadsPage.pagination}
        metrics={leadsPage.metrics}
        initialFilters={{ status, source, q, overdue, today }}
        services={services.map((s) => ({ id: s.id, name: s.name }))}
        waTemplates={waTemplates}
      />
    </div>
  );
}
