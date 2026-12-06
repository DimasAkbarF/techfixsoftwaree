"use client";

import * as React from "react";
import {
  LEAD_STATUS_META,
  PIPELINE_STRIP_STATUSES,
  type LeadStatusKey,
} from "@/lib/lead-status";
import { formatRupiah } from "@/lib/phone";
import type { DashboardStageFilter } from "./dashboard-workspace";

interface DashboardPipelineStripProps {
  stageCounts: Record<LeadStatusKey, number>;
  stageValues: Record<LeadStatusKey, number>;
  activeFilter: DashboardStageFilter;
  onSelectFilter: (filter: DashboardStageFilter) => void;
}

export function DashboardPipelineStrip({
  stageCounts,
  stageValues,
  activeFilter,
  onSelectFilter,
}: DashboardPipelineStripProps) {
  return (
    <section
      aria-label="Ringkasan tahap pipeline"
      className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-xs"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-heading text-xs font-bold uppercase tracking-wider text-slate-700">
            Tahap Pipeline Customer (Klik untuk Filter Tabel)
          </h2>
          <p className="text-[11px] text-slate-500">
            Pantau jumlah customer yang sedang analisa, negosiasi harga, hingga terjadwal secara
            real-time.
          </p>
        </div>
        {activeFilter !== "ALL" && (
          <button
            type="button"
            onClick={() => onSelectFilter("ALL")}
            className="cursor-pointer rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
          >
            Tampilkan Semua Tahap ✕
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
        {PIPELINE_STRIP_STATUSES.map((statusKey) => {
          const meta = LEAD_STATUS_META[statusKey];
          const count = stageCounts[statusKey] ?? 0;
          const value = stageValues[statusKey] ?? 0;
          const isSelected = activeFilter === statusKey;

          return (
            <button
              key={statusKey}
              type="button"
              onClick={() => onSelectFilter(isSelected ? "ALL" : statusKey)}
              className={`group flex cursor-pointer flex-col justify-between rounded-xl border p-3 text-left transition-all ${
                isSelected
                  ? "border-[#0f766e] bg-[#f0fdfa] ring-2 ring-[#0f766e]/20"
                  : "border-slate-200 bg-slate-50/50 hover:border-slate-300 hover:bg-white"
              }`}
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-700">
                  <span className={`h-2 w-2 shrink-0 rounded-full ${meta.dotClass}`} />
                  <span className="truncate">{meta.shortLabel}</span>
                </span>
              </div>

              <div className="mt-2 flex items-baseline justify-between gap-1">
                <span className="font-mono text-xl font-bold text-[#0b1220] tabular-nums">
                  {count}
                </span>
                <span className="text-[10px] text-slate-500">org</span>
              </div>

              <div className="mt-1 truncate font-mono text-[10px] font-medium text-slate-500">
                {value > 0 ? formatRupiah(value) : "—"}
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
