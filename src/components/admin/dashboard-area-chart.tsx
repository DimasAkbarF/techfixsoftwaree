"use client";

import * as React from "react";
import Link from "next/link";
import { formatRupiah } from "@/lib/phone";
import { IconExternalLink } from "@tabler/icons-react";

export interface DailySeriesPoint {
  date: string;
  label: string;
  leads: number;
  done: number;
  revenue: number;
}

interface DashboardAreaChartProps {
  series90d: DailySeriesPoint[];
}

type ChartRange = 7 | 30 | 90;

interface ChartPoint {
  x: number;
  y: number;
}

function buildSmoothPath(pts: ChartPoint[], minY: number, maxY: number) {
  if (pts.length < 2) return "";
  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = Math.min(maxY, Math.max(minY, p1.y + (p2.y - p0.y) / 6));
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = Math.min(maxY, Math.max(minY, p2.y - (p3.y - p1.y) / 6));
    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

export function DashboardAreaChart({ series90d }: DashboardAreaChartProps) {
  const [range, setRange] = React.useState<ChartRange>(30);
  const [hoverIdx, setHoverIdx] = React.useState<number | null>(null);

  const slice = React.useMemo(() => series90d.slice(-range), [series90d, range]);
  const totalLeadsInRange = React.useMemo(
    () => slice.reduce((acc, d) => acc + d.leads, 0),
    [slice]
  );
  const totalRevenueInRange = React.useMemo(
    () => slice.reduce((acc, d) => acc + d.revenue, 0),
    [slice]
  );

  const W = 920;
  const H = 200;
  const padL = 34;
  const padT = 14;
  const padB = 10;
  const plotW = W - padL;
  const plotH = H - padT - padB;

  const maxVal = Math.max(4, ...slice.map((d) => d.leads));

  const leadPts = React.useMemo(
    () =>
      slice.map((d, i) => ({
        x: padL + (slice.length <= 1 ? plotW / 2 : (i / (slice.length - 1)) * plotW),
        y: padT + (1 - d.leads / maxVal) * plotH,
      })),
    [slice, maxVal, plotW, plotH]
  );

  const donePts = React.useMemo(
    () =>
      slice.map((d, i) => ({
        x: padL + (slice.length <= 1 ? plotW / 2 : (i / (slice.length - 1)) * plotW),
        y: padT + (1 - d.done / maxVal) * plotH,
      })),
    [slice, maxVal, plotW, plotH]
  );

  const leadLine = buildSmoothPath(leadPts, padT, H - padB);
  const doneLine = buildSmoothPath(donePts, padT, H - padB);

  const leadArea =
    leadPts.length >= 2
      ? `${leadLine} L ${leadPts[leadPts.length - 1].x.toFixed(1)} ${H} L ${leadPts[0].x.toFixed(1)} ${H} Z`
      : "";
  const doneArea =
    donePts.length >= 2
      ? `${doneLine} L ${donePts[donePts.length - 1].x.toFixed(1)} ${H} L ${donePts[0].x.toFixed(1)} ${H} Z`
      : "";

  const xLabels = React.useMemo(() => {
    if (slice.length === 0) return [];
    const step = Math.max(1, Math.floor(slice.length / 6));
    const result: string[] = [];
    for (let i = 0; i < slice.length; i += step) {
      result.push(slice[i].label);
    }
    const last = slice[slice.length - 1].label;
    if (result[result.length - 1] !== last) result.push(last);
    return result;
  }, [slice]);

  const activeData = hoverIdx !== null ? slice[hoverIdx] : null;
  const activeLeadPt = hoverIdx !== null ? leadPts[hoverIdx] : null;
  const activeDonePt = hoverIdx !== null ? donePts[hoverIdx] : null;

  return (
    <section
      aria-label="Grafik tren lead dan order selesai"
      className="rounded-xl border border-[#dbe7e4] bg-white p-5 shadow-2xs"
    >
      <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-heading text-sm font-semibold text-[#0b1220]">
            Performa Lead &amp; Transaksi Selesai
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            {totalLeadsInRange} konsultasi masuk · {formatRupiah(totalRevenueInRange)} omzet selesai
            dalam {range} hari terakhir (WIB)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-3 text-[11px] text-slate-600">
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span className="h-2.5 w-2.5 rounded-xs bg-[#0d9488]" />
              Lead Masuk
            </span>
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span className="h-2.5 w-2.5 rounded-xs bg-[#0b1220]" />
              Selesai (DONE)
            </span>
          </div>

          <div
            role="group"
            aria-label="Pilih rentang waktu grafik"
            className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs"
          >
            {([90, 30, 7] as const).map((days) => (
              <button
                key={days}
                type="button"
                onClick={() => {
                  setRange(days);
                  setHoverIdx(null);
                }}
                aria-pressed={range === days}
                className={`cursor-pointer whitespace-nowrap rounded-md px-2.5 py-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e] ${
                  range === days
                    ? "bg-white font-semibold text-[#0b1220] shadow-2xs ring-1 ring-slate-200"
                    : "font-medium text-slate-600 hover:text-[#0b1220]"
                }`}
              >
                {days} Hari
              </button>
            ))}
          </div>
        </div>
      </div>

      {totalLeadsInRange === 0 ? (
        <div className="mt-4 flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/60 px-4 py-10 text-center">
          <p className="text-sm font-semibold text-[#0b1220]">
            Belum ada aktivitas tercatat dalam {range} hari terakhir
          </p>
          <p className="mt-1 max-w-md text-xs text-slate-500">
            Sistem Auto-Capture sedang aktif — setiap klik tombol WhatsApp, Diagnosa Cepat, Live
            Chat CS, dan Form Konsultasi otomatis mengisi grafik ini.
          </p>
          <Link
            href="/admin/leads"
            className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 text-xs font-semibold text-[#0b1220] transition-colors hover:bg-slate-50"
          >
            <span>Lihat Daftar Auto-Capture Leads</span>
            <IconExternalLink className="h-3.5 w-3.5 text-slate-500" />
          </Link>
        </div>
      ) : (
        <div className="relative mt-4">
          {activeData && (
            <div className="pointer-events-none absolute top-1 right-2 z-10 rounded-lg border border-slate-700 bg-[#0b1220] px-3 py-2 text-xs text-white shadow-lg">
              <p className="font-mono text-[11px] text-[#5eead4]">{activeData.date}</p>
              <div className="mt-1 space-y-0.5 font-mono text-[11px] tabular-nums">
                <p>Lead Masuk: {activeData.leads}</p>
                <p className="text-slate-300">
                  Selesai: {activeData.done} ({formatRupiah(activeData.revenue)})
                </p>
              </div>
            </div>
          )}

          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="h-52 w-full overflow-visible"
            role="img"
            aria-label={`Grafik tren ${range} hari terakhir`}
            onMouseLeave={() => setHoverIdx(null)}
          >
            <defs>
              <linearGradient id="tfTealArea" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#14b8a6" stopOpacity="0.32" />
                <stop offset="100%" stopColor="#14b8a6" stopOpacity="0.02" />
              </linearGradient>
              <linearGradient id="tfNavyArea" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#0b1220" stopOpacity="0.20" />
                <stop offset="100%" stopColor="#0b1220" stopOpacity="0.02" />
              </linearGradient>
            </defs>

            {/* Horizontal gridlines + Y ticks */}
            {[1, 0.75, 0.5, 0.25, 0].map((t) => {
              const y = padT + (1 - t) * plotH;
              const val = Math.round(maxVal * t);
              return (
                <g key={t}>
                  <line
                    x1={padL}
                    y1={y}
                    x2={W}
                    y2={y}
                    stroke="#e2e8f0"
                    strokeDasharray="3 4"
                    strokeWidth="1"
                  />
                  <text
                    x={padL - 8}
                    y={y + 3}
                    textAnchor="end"
                    fill="#94a3b8"
                    fontSize="11"
                    fontFamily="var(--font-mono), monospace"
                  >
                    {val}
                  </text>
                </g>
              );
            })}

            {/* Area & Line Series */}
            {leadArea && <path d={leadArea} fill="url(#tfTealArea)" />}
            {leadLine && (
              <path
                d={leadLine}
                fill="none"
                stroke="#0d9488"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            )}
            {doneArea && <path d={doneArea} fill="url(#tfNavyArea)" />}
            {doneLine && (
              <path
                d={doneLine}
                fill="none"
                stroke="#0b1220"
                strokeWidth="2"
                strokeLinecap="round"
              />
            )}

            {/* Hover Guide & Dots */}
            {activeLeadPt && activeDonePt && (
              <g>
                <line
                  x1={activeLeadPt.x}
                  y1={padT}
                  x2={activeLeadPt.x}
                  y2={H}
                  stroke="#0d9488"
                  strokeDasharray="3 3"
                  strokeWidth="1.2"
                />
                <circle
                  cx={activeLeadPt.x}
                  cy={activeLeadPt.y}
                  r="4.5"
                  fill="#ffffff"
                  stroke="#0d9488"
                  strokeWidth="2.5"
                />
                <circle
                  cx={activeDonePt.x}
                  cy={activeDonePt.y}
                  r="4"
                  fill="#ffffff"
                  stroke="#0b1220"
                  strokeWidth="2.2"
                />
              </g>
            )}

            {/* Interactive Hit Columns */}
            {leadPts.map((pt, idx) => {
              const colW = plotW / Math.max(1, leadPts.length);
              return (
                <rect
                  key={slice[idx]?.date ?? idx}
                  x={pt.x - colW / 2}
                  y={0}
                  width={colW}
                  height={H}
                  fill="transparent"
                  className="cursor-pointer"
                  onMouseEnter={() => setHoverIdx(idx)}
                />
              );
            })}
          </svg>

          <div className="mt-2 flex items-center justify-between pl-8 font-mono text-[11px] text-slate-400">
            {xLabels.map((lbl, idx) => (
              <span key={`${lbl}-${idx}`}>{lbl}</span>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
