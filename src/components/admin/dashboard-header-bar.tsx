"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  IconAlertTriangle,
  IconCash,
  IconMessageCircle,
  IconPlus,
  IconRefresh,
} from "@tabler/icons-react";
import { useAdminShell } from "@/components/admin/admin-shell";
import { formatRupiah } from "@/lib/phone";
import type { DashboardStageFilter } from "./dashboard-workspace";

interface DashboardHeaderBarProps {
  dueLeadsCount: number;
  coldLeadsCount: number;
  unpaidSummary: { count: number; totalRemaining: number };
  unreadChatsCount: number;
  activeFilter: DashboardStageFilter;
  onSelectFilter: (filter: DashboardStageFilter) => void;
}

export function DashboardHeaderBar({
  dueLeadsCount,
  coldLeadsCount,
  unpaidSummary,
  unreadChatsCount,
  activeFilter,
  onSelectFilter,
}: DashboardHeaderBarProps) {
  const router = useRouter();
  const { openManualOrder } = useAdminShell();
  const [refreshing, setRefreshing] = React.useState(false);

  const handleRefresh = () => {
    setRefreshing(true);
    router.refresh();
    window.setTimeout(() => setRefreshing(false), 600);
  };

  return (
    <section
      aria-label="Aksi cepat operasional"
      className="flex flex-col gap-3 rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between sm:px-5"
    >
      <div className="min-w-0 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="font-heading text-base font-bold tracking-tight text-[#0b1220]">
            Pusat Kontrol CS &amp; Order
          </h1>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            Data Real-Time
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <span>
            {dueLeadsCount > 0
              ? `${dueLeadsCount} prospek aktif butuh perhatian`
              : "Semua prospek sudah tertangani rapi"}
          </span>

          {coldLeadsCount > 0 && (
            <button
              type="button"
              onClick={() => onSelectFilter(activeFilter === "COLD" ? "ALL" : "COLD")}
              className={`inline-flex cursor-pointer items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition-colors ${
                activeFilter === "COLD"
                  ? "border-amber-600 bg-amber-600 text-white"
                  : "border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100"
              }`}
            >
              <IconAlertTriangle className="h-3.5 w-3.5" />
              {coldLeadsCount} lead dingin (&gt;24j)
            </button>
          )}

          {unpaidSummary.count > 0 && (
            <button
              type="button"
              onClick={() => onSelectFilter(activeFilter === "UNPAID" ? "ALL" : "UNPAID")}
              className={`inline-flex cursor-pointer items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition-colors ${
                activeFilter === "UNPAID"
                  ? "border-rose-600 bg-rose-600 text-white"
                  : "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
              }`}
            >
              <IconCash className="h-3.5 w-3.5" />
              {unpaidSummary.count} belum lunas ({formatRupiah(unpaidSummary.totalRemaining)})
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => openManualOrder({ source: "WA_MANUAL" }, () => router.refresh())}
          className="inline-flex h-9 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl bg-[#0f766e] px-3.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#0d9488]"
        >
          <IconPlus className="h-4 w-4" />
          Catat Lead WA
        </button>

        <Link
          href="/admin/chats"
          className={`inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-xl border px-3 text-xs font-semibold transition-colors ${
            unreadChatsCount > 0
              ? "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
              : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          }`}
        >
          <IconMessageCircle className="h-4 w-4" />
          Live Chat
          {unreadChatsCount > 0 && (
            <span className="rounded-full bg-rose-600 px-1.5 py-0.2 font-mono text-[10px] text-white">
              {unreadChatsCount}
            </span>
          )}
        </Link>

        <button
          type="button"
          onClick={handleRefresh}
          aria-label="Muat ulang data dashboard"
          className="inline-flex h-9 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
        >
          <IconRefresh className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
          <span className="hidden sm:inline">Refresh</span>
        </button>
      </div>
    </section>
  );
}
