import * as React from "react";
import Link from "next/link";
import { IconTrendingUp, IconTrendingDown, IconMinus } from "@tabler/icons-react";
import { formatRupiah } from "@/lib/phone";

interface DashboardSectionCardsProps {
  revenue30d: number;
  revenuePrev30d: number;
  avgTicketSize: number;
  pipelineValue: number;
  negotiatingValue: number;
  scheduledValue: number;
  negotiatingCount: number;
  analysingCount: number;
  scheduledCount: number;
  totalLeads30d: number;
  inquiries30d: number;
  autoCaptured24h: number;
  dueLeadsCount: number;
  newLeadsCount: number;
  closingRate30d: number;
  doneCount30d: number;
  unreadChatsCount: number;
  openChatsCount: number;
}

function computeDelta(current: number, previous: number) {
  if (previous <= 0) {
    return current > 0
      ? { label: "Baru tercatat", tone: "positive" as const, note: "Periode pertama bertransaksi" }
      : { label: "0%", tone: "neutral" as const, note: "Belum ada transaksi selesai" };
  }
  const pct = Math.round(((current - previous) / previous) * 100);
  if (pct > 0) {
    return {
      label: `+${pct}%`,
      tone: "positive" as const,
      note: `Naik dari ${formatRupiah(previous)} periode lalu`,
    };
  }
  if (pct < 0) {
    return {
      label: `${pct}%`,
      tone: "negative" as const,
      note: `Turun dari ${formatRupiah(previous)} periode lalu`,
    };
  }
  return {
    label: "0%",
    tone: "neutral" as const,
    note: `Stabil di ${formatRupiah(previous)}`,
  };
}

export function DashboardSectionCards({
  revenue30d,
  revenuePrev30d,
  avgTicketSize,
  pipelineValue,
  negotiatingValue,
  scheduledValue,
  negotiatingCount,
  analysingCount,
  scheduledCount,
  totalLeads30d,
  inquiries30d,
  autoCaptured24h,
  dueLeadsCount,
  newLeadsCount,
  closingRate30d,
  doneCount30d,
  unreadChatsCount,
  openChatsCount,
}: DashboardSectionCardsProps) {
  const revDelta = computeDelta(revenue30d, revenuePrev30d);

  return (
    <section
      aria-label="Ringkasan KPI operasional"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      {/* Card 1: Omzet Selesai (30H) */}
      <Link
        href="/admin/leads"
        className="admin-kpi-card group flex flex-col justify-between rounded-2xl border border-[#E2E8F0] p-5 shadow-xs transition-all duration-150 hover:-translate-y-0.5 hover:border-[#0F766E]/45 hover:shadow-md"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-slate-500">Omzet Selesai (30H)</span>
          <span
            className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 font-mono text-[11px] font-semibold ${
              revDelta.tone === "positive"
                ? "border-teal-200 bg-teal-50 text-teal-800"
                : revDelta.tone === "negative"
                  ? "border-rose-200 bg-rose-50 text-rose-700"
                  : "border-slate-200 bg-white text-slate-600"
            }`}
          >
            {revDelta.tone === "positive" ? (
              <IconTrendingUp className="h-3 w-3" />
            ) : revDelta.tone === "negative" ? (
              <IconTrendingDown className="h-3 w-3" />
            ) : (
              <IconMinus className="h-3 w-3" />
            )}
            {revDelta.label}
          </span>
        </div>

        <div className="mt-2.5 truncate font-mono text-2xl font-bold tracking-tight text-[#0b1220] tabular-nums">
          {formatRupiah(revenue30d)}
        </div>

        <div className="mt-4 space-y-0.5 text-xs">
          <p className="truncate font-medium text-[#0b1220]">{revDelta.note}</p>
          <p className="truncate text-[11px] text-slate-500">
            {avgTicketSize > 0
              ? `Rata-rata ${formatRupiah(avgTicketSize)} / transaksi`
              : "Catat harga deal saat order selesai"}
          </p>
        </div>
      </Link>

      {/* Card 2: Pipeline Aktif (Negosiasi + Dijadwalkan) */}
      <Link
        href="/admin/leads"
        className="admin-kpi-card group flex flex-col justify-between rounded-2xl border border-[#E2E8F0] p-5 shadow-xs transition-all duration-150 hover:-translate-y-0.5 hover:border-[#0F766E]/45 hover:shadow-md"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-slate-500">Pipeline Aktif</span>
          <span className="inline-flex items-center whitespace-nowrap rounded-full border border-slate-200 bg-white px-2 py-0.5 font-mono text-[11px] font-semibold text-[#0b1220]">
            {scheduledCount + negotiatingCount} deal aktif
          </span>
        </div>

        <div className="mt-2.5 truncate font-mono text-2xl font-bold tracking-tight text-[#0b1220] tabular-nums">
          {formatRupiah(pipelineValue)}
        </div>

        <div className="mt-4 space-y-0.5 text-xs">
          <p className="truncate font-medium text-[#0b1220]">
            {scheduledCount} jadwal ({formatRupiah(scheduledValue)}) · {negotiatingCount} nego (
            {formatRupiah(negotiatingValue)})
          </p>
          <p className="truncate text-[11px] text-slate-500">
            {analysingCount > 0
              ? `+ ${analysingCount} perangkat sedang proses analisa`
              : "Total estimasi deal Negosiasi & Dijadwalkan"}
          </p>
        </div>
      </Link>

      {/* Card 3: Lead Masuk (30H) */}
      <Link
        href="/admin/leads"
        className="admin-kpi-card group flex flex-col justify-between rounded-2xl border border-[#E2E8F0] p-5 shadow-xs transition-all duration-150 hover:-translate-y-0.5 hover:border-[#0F766E]/45 hover:shadow-md"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-slate-500">Lead Masuk (30H)</span>
          <span
            className={`inline-flex items-center whitespace-nowrap rounded-full border px-2 py-0.5 font-mono text-[11px] font-semibold ${
              dueLeadsCount > 0
                ? "border-amber-200 bg-amber-50 text-amber-800"
                : "border-slate-200 bg-white text-slate-600"
            }`}
          >
            {dueLeadsCount} tindak lanjut
          </span>
        </div>

        <div className="mt-2.5 flex items-baseline gap-2">
          <span className="font-mono text-2xl font-bold tracking-tight text-[#0b1220] tabular-nums">
            {totalLeads30d}
          </span>
          {inquiries30d > 0 && (
            <span className="font-mono text-xs font-semibold text-teal-700">
              +{inquiries30d} klik WA
            </span>
          )}
        </div>

        <div className="mt-4 space-y-0.5 text-xs">
          <p className="truncate font-medium text-[#0b1220]">
            {newLeadsCount > 0
              ? `${newLeadsCount} lead baru menunggu respons`
              : "Semua lead sudah direspons"}
          </p>
          <p className="truncate text-[11px] text-slate-500">
            Auto-capture aktif · {autoCaptured24h} masuk dalam 24 jam
          </p>
        </div>
      </Link>

      {/* Card 4: Closing Rate & Live CS */}
      <Link
        href="/admin/chats"
        className="admin-kpi-card group flex flex-col justify-between rounded-2xl border border-[#E2E8F0] p-5 shadow-xs transition-all duration-150 hover:-translate-y-0.5 hover:border-[#0F766E]/45 hover:shadow-md"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-slate-500">Closing Rate &amp; CS</span>
          <span
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2 py-0.5 font-mono text-[11px] font-semibold ${
              unreadChatsCount > 0
                ? "border-rose-200 bg-rose-50 text-rose-700"
                : "border-teal-200 bg-teal-50 text-teal-800"
            }`}
          >
            {unreadChatsCount > 0 && <span className="h-1.5 w-1.5 rounded-full bg-rose-600" />}
            {unreadChatsCount > 0 ? `${unreadChatsCount} unread` : `${openChatsCount} aktif`}
          </span>
        </div>

        <div className="mt-2.5 font-mono text-2xl font-bold tracking-tight text-[#0b1220] tabular-nums">
          {closingRate30d}%
        </div>

        <div className="mt-4 space-y-0.5 text-xs">
          <p className="truncate font-medium text-[#0b1220]">
            {doneCount30d} selesai dari {totalLeads30d} lead
          </p>
          <p className="truncate text-[11px] text-slate-500">
            {unreadChatsCount > 0
              ? `${openChatsCount} sesi Live Chat perlu dibalas`
              : "Tidak ada pesan Live Chat tertunda"}
          </p>
        </div>
      </Link>
    </section>
  );
}
