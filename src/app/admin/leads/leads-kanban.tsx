"use client";

import * as React from "react";
import { LeadStatus } from "@prisma/client";
import {
  IconClock,
  IconDeviceMobile,
  IconGripVertical,
} from "@tabler/icons-react";
import { formatRupiah } from "@/lib/phone";
import {
  LEAD_SOURCE_META,
  PAYMENT_STATUS_META,
  type LeadSourceValue,
  type PaymentStatusValue,
} from "@/lib/service-receipt";
import type { LeadItem } from "./leads-manager";

interface KanbanColumn {
  status: LeadStatus;
  title: string;
  countBadgeClass: string;
}

const KANBAN_COLUMNS: KanbanColumn[] = [
  { status: "NEW", title: "Baru Masuk", countBadgeClass: "bg-sky-50 text-sky-700" },
  { status: "ANALYSING", title: "Proses Analisa", countBadgeClass: "bg-violet-50 text-violet-700" },
  { status: "NEGOTIATING", title: "Negosiasi Harga", countBadgeClass: "bg-amber-50 text-amber-800" },
  { status: "SCHEDULED", title: "Dijadwalkan", countBadgeClass: "bg-teal-50 text-teal-800" },
  { status: "DONE", title: "Selesai", countBadgeClass: "bg-emerald-50 text-emerald-800" },
];

interface LeadsKanbanProps {
  leads: LeadItem[];
  selectedLeadId: string | null;
  movingLeadId: string | null;
  onSelectLead: (lead: LeadItem) => void;
  onMoveLeadStatus: (leadId: string, nextStatus: LeadStatus) => Promise<void>;
}

export function LeadsKanban({
  leads,
  selectedLeadId,
  movingLeadId,
  onSelectLead,
  onMoveLeadStatus,
}: LeadsKanbanProps) {
  const [draggingId, setDraggingId] = React.useState<string | null>(null);
  const [dragOverStatus, setDragOverStatus] = React.useState<LeadStatus | null>(null);

  const grouped = React.useMemo(() => {
    const map: Record<LeadStatus, LeadItem[]> = {
      INQUIRY: [],
      NEW: [],
      CONTACTED: [],
      ANALYSING: [],
      NEGOTIATING: [],
      SCHEDULED: [],
      DONE: [],
      CANCELLED: [],
    };
    for (const lead of leads) {
      if (map[lead.status]) {
        map[lead.status].push(lead);
      }
    }
    return map;
  }, [leads]);

  const handleDropOnColumn = async (targetStatus: LeadStatus, e: React.DragEvent) => {
    e.preventDefault();
    setDragOverStatus(null);
    const leadId = e.dataTransfer.getData("text/plain") || draggingId;
    setDraggingId(null);
    if (!leadId) return;
    const item = leads.find((l) => l.id === leadId);
    if (!item || item.status === targetStatus) return;
    await onMoveLeadStatus(leadId, targetStatus);
  };

  return (
    <div className="space-y-2">
      <p className="text-[11px] text-[var(--color-muted)]">
        Tarik kartu ke kolom lain untuk memindahkan status, atau pakai pilihan status di bawah kartu (ramah HP &amp; keyboard). Klik kartu untuk membuka detail lengkap.
      </p>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-5">
        {KANBAN_COLUMNS.map((col) => {
          const items = grouped[col.status] || [];
          const isDropActive = dragOverStatus === col.status;

          return (
            <section
              key={col.status}
              aria-label={`Kolom ${col.title}`}
              onDragOver={(e) => {
                e.preventDefault();
                e.dataTransfer.dropEffect = "move";
                if (dragOverStatus !== col.status) setDragOverStatus(col.status);
              }}
              onDragLeave={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                  setDragOverStatus((prev) => (prev === col.status ? null : prev));
                }
              }}
              onDrop={(e) => void handleDropOnColumn(col.status, e)}
              className={`flex min-h-[320px] flex-col overflow-hidden rounded-[var(--radius)] border bg-[#f8faf9] transition-colors ${
                isDropActive
                  ? "border-[#0f766e] bg-[#e7f3ef]/60"
                  : "border-[var(--color-border)]"
              }`}
            >
              <header className="flex items-center justify-between border-b border-[var(--color-border)] bg-white px-3 py-2.5">
                <h3 className="text-xs font-bold text-[var(--color-primary)]">
                  {col.title}
                </h3>
                <span
                  className={`rounded px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums ${col.countBadgeClass}`}
                >
                  {items.length}
                </span>
              </header>

              <div className="flex flex-1 flex-col gap-2 p-2.5">
                {items.length === 0 ? (
                  <div className="flex flex-1 items-center justify-center rounded-lg border border-dashed border-slate-200 px-3 py-6 text-center text-[11px] text-slate-400">
                    Kosong
                  </div>
                ) : (
                  items.map((lead) => {
                    const isSelected = selectedLeadId === lead.id;
                    const isMoving = movingLeadId === lead.id;
                    const srcMeta = LEAD_SOURCE_META[lead.source as LeadSourceValue];
                    const payMeta = PAYMENT_STATUS_META[lead.paymentStatus as PaymentStatusValue];
                    const overdue =
                      lead.nextFollowUpAt &&
                      new Date(lead.nextFollowUpAt).getTime() < Date.now() &&
                      lead.status !== "DONE" &&
                      lead.status !== "CANCELLED";

                    return (
                      <article
                        key={lead.id}
                        draggable={!isMoving}
                        onDragStart={(e) => {
                          setDraggingId(lead.id);
                          e.dataTransfer.effectAllowed = "move";
                          e.dataTransfer.setData("text/plain", lead.id);
                        }}
                        onDragEnd={() => {
                          setDraggingId(null);
                          setDragOverStatus(null);
                        }}
                        className={`rounded-lg border bg-white p-3 text-xs transition-all ${
                          isSelected
                            ? "border-[#0f766e] ring-2 ring-[#0f766e]/20"
                            : "border-slate-200 hover:border-slate-300"
                        } ${draggingId === lead.id ? "opacity-50" : ""} ${
                          isMoving ? "opacity-60" : ""
                        }`}
                      >
                        <div className="flex items-start gap-1.5">
                          <IconGripVertical
                            aria-hidden="true"
                            className="mt-0.5 h-3.5 w-3.5 shrink-0 cursor-grab text-slate-400"
                          />
                          <button
                            type="button"
                            onClick={() => onSelectLead(lead)}
                            className="min-w-0 flex-1 cursor-pointer text-left focus-visible:outline-none focus-visible:underline"
                          >
                            <div className="flex flex-wrap items-center gap-1">
                              <span className="truncate font-semibold text-[#0b1220]">
                                {lead.name}
                              </span>
                              {srcMeta && (
                                <span
                                  className={`rounded border px-1 py-0.2 font-mono text-[9px] font-medium ${srcMeta.badgeClass}`}
                                >
                                  {srcMeta.shortLabel}
                                </span>
                              )}
                            </div>

                            <div className="mt-1 flex items-center gap-1 text-[11px] text-slate-600">
                              <IconDeviceMobile className="h-3 w-3 shrink-0 text-slate-400" />
                              <span className="truncate">{lead.deviceType}</span>
                            </div>

                            {lead.service?.name && (
                              <p className="mt-0.5 truncate text-[11px] font-medium text-[#0f766e]">
                                {lead.service.name}
                              </p>
                            )}

                            <div className="mt-2 flex flex-wrap items-center gap-1.5">
                              {lead.agreedPrice && lead.agreedPrice > 0 ? (
                                <span className="font-mono text-[11px] font-semibold text-[#0b1220]">
                                  {formatRupiah(lead.agreedPrice)}
                                </span>
                              ) : null}
                              {lead.paymentStatus !== "UNPAID" && payMeta && (
                                <span
                                  className={`rounded border px-1.5 py-0.5 font-mono text-[9px] font-semibold ${payMeta.badgeClass}`}
                                >
                                  {payMeta.label}
                                </span>
                              )}
                            </div>

                            {lead.nextFollowUpAt && lead.status !== "DONE" && (
                              <div
                                className={`mt-1.5 inline-flex items-center gap-1 font-mono text-[10px] ${
                                  overdue ? "font-semibold text-rose-600" : "text-slate-500"
                                }`}
                                suppressHydrationWarning
                              >
                                <IconClock className="h-3 w-3 shrink-0" />
                                <span>
                                  {new Date(lead.nextFollowUpAt).toLocaleDateString("id-ID", {
                                    day: "numeric",
                                    month: "short",
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  })}
                                </span>
                              </div>
                            )}
                          </button>
                        </div>

                        <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-slate-100 pt-2">
                          <label htmlFor={`kanban-move-${lead.id}`} className="sr-only">
                            Pindah status {lead.name}
                          </label>
                          <select
                            id={`kanban-move-${lead.id}`}
                            value={lead.status}
                            disabled={isMoving}
                            onChange={(e) => {
                              const next = e.target.value as LeadStatus;
                              if (next !== lead.status) {
                                void onMoveLeadStatus(lead.id, next);
                              }
                            }}
                            className="h-6 w-full rounded border border-slate-200 bg-[#f8faf9] px-1.5 text-[10px] font-medium text-slate-700 focus:border-[#0f766e] focus:outline-none"
                          >
                            <option value="INQUIRY">Klik WA / Tanya</option>
                            <option value="NEW">Baru Masuk</option>
                            <option value="CONTACTED">Sudah Dihubungi</option>
                            <option value="ANALYSING">Proses Analisa</option>
                            <option value="NEGOTIATING">Negosiasi Harga</option>
                            <option value="SCHEDULED">Dijadwalkan</option>
                            <option value="DONE">Selesai</option>
                            <option value="CANCELLED">Batal</option>
                          </select>
                        </div>
                      </article>
                    );
                  })
                )}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
