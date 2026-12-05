"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  IconSearch,
  IconDownload,
  IconBrandWhatsapp,
  IconEdit,
  IconX,
  IconLoader2,
  IconCopy,
  IconCheck,
  IconAlertCircle,
} from "@tabler/icons-react";
import type { AdminDashboardLeadItem } from "@/lib/admin-data";
import { formatRupiah, isValidWhatsappNumber, normalizePhone } from "@/lib/phone";
import { LEAD_SOURCE_META, type LeadSourceValue } from "@/lib/service-receipt";
import { SITE_URL } from "@/lib/site";

type TabId = "all" | "due" | "chats" | "services";

interface OpenChatItem {
  id: string;
  shortCode: string;
  customerName: string;
  customerPhone: string | null;
  pagePath: string | null;
  unreadByAdmin: number;
  lastMessageAt: Date | string;
}

interface TopServiceItem {
  serviceName: string;
  leadCount: number;
  doneCount: number;
  revenue: number;
}

interface CatalogHealth {
  activeServicesCount: number;
  articlesCount: number;
  draftArticlesCount: number;
  articlesMissingMetaCount: number;
  testimonialsCount: number;
  whatsappConfigured: boolean;
  waWebhookConfigured: boolean;
  sameAsConfigured: boolean;
}

interface DashboardDataTableProps {
  leads: AdminDashboardLeadItem[];
  dueLeadsCount: number;
  openChats: OpenChatItem[];
  unreadChatsCount: number;
  topServices: TopServiceItem[];
  catalogHealth: CatalogHealth;
}

const STATUS_STYLES: Record<string, { badge: string; dot: string; label: string }> = {
  INQUIRY: {
    badge: "border-cyan-200 bg-cyan-50 text-cyan-800",
    dot: "bg-cyan-500",
    label: "TANYA / KLIK",
  },
  NEW: {
    badge: "border-sky-200 bg-sky-50 text-sky-800",
    dot: "bg-sky-500",
    label: "NEW",
  },
  CONTACTED: {
    badge: "border-amber-200 bg-amber-50 text-amber-800",
    dot: "bg-amber-500",
    label: "CONTACTED",
  },
  SCHEDULED: {
    badge: "border-teal-200 bg-teal-50 text-teal-800",
    dot: "bg-teal-600",
    label: "SCHEDULED",
  },
  DONE: {
    badge: "border-emerald-200 bg-emerald-50 text-emerald-800",
    dot: "bg-emerald-600",
    label: "DONE",
  },
  CANCELLED: {
    badge: "border-slate-200 bg-slate-100 text-slate-600",
    dot: "bg-slate-400",
    label: "CANCELLED",
  },
};

function StatusPill({ status }: { status: string }) {
  const st = STATUS_STYLES[status] ?? STATUS_STYLES.CANCELLED;
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-semibold ${st.badge}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${st.dot}`} />
      {st.label}
    </span>
  );
}

function formatShortDate(date: Date | string) {
  return new Date(date).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

const PAGE_SIZE = 8;

export function DashboardDataTable({
  leads,
  dueLeadsCount,
  openChats,
  unreadChatsCount,
  topServices,
  catalogHealth,
}: DashboardDataTableProps) {
  const router = useRouter();

  const [tab, setTab] = React.useState<TabId>("all");
  const [search, setSearch] = React.useState("");
  const [page, setPage] = React.useState(1);
  const [copiedLink, setCopiedLink] = React.useState(false);

  // Quick Update Drawer / Dialog state (PATCH /api/v1/admin/leads/[id])
  const [editingLead, setEditingLead] = React.useState<AdminDashboardLeadItem | null>(null);
  const [editStatus, setEditStatus] = React.useState("NEW");
  const [editPrice, setEditPrice] = React.useState("");
  const [editNote, setEditNote] = React.useState("");
  const [savingEdit, setSavingEdit] = React.useState(false);
  const [editError, setEditError] = React.useState<string | null>(null);
  const editDialogRef = React.useRef<HTMLDialogElement>(null);

  React.useEffect(() => {
    setPage(1);
  }, [tab, search]);

  React.useEffect(() => {
    const dialog = editDialogRef.current;
    if (!dialog) return;
    if (editingLead && !dialog.open) {
      dialog.showModal();
    } else if (!editingLead && dialog.open) {
      dialog.close();
    }
  }, [editingLead]);

  // Safari fallback for closedby="any" on quick-edit dialog
  React.useEffect(() => {
    const dialog = editDialogRef.current;
    if (!dialog || "closedBy" in HTMLDialogElement.prototype) return;

    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };

    let pressedOutside = false;
    const onDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) dialog.close();
      pressedOutside = false;
    };

    dialog.addEventListener("pointerdown", onDown);
    dialog.addEventListener("pointerup", onUp);
    return () => {
      dialog.removeEventListener("pointerdown", onDown);
      dialog.removeEventListener("pointerup", onUp);
    };
  }, []);

  const openEdit = (lead: AdminDashboardLeadItem) => {
    setEditingLead(lead);
    setEditStatus(lead.status);
    setEditPrice(lead.agreedPrice ? String(lead.agreedPrice) : "");
    setEditNote(lead.adminNote || "");
    setEditError(null);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingLead) return;
    setSavingEdit(true);
    setEditError(null);

    try {
      const parsedPrice = editPrice.trim() ? parseInt(editPrice.replace(/\D/g, ""), 10) : null;
      const res = await fetch(`/api/v1/admin/leads/${editingLead.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: editStatus,
          agreedPrice: Number.isFinite(parsedPrice) ? parsedPrice : null,
          adminNote: editNote.trim() || null,
        }),
      });

      const payload = (await res.json().catch(() => null)) as {
        success?: boolean;
        error?: { message?: string };
      } | null;

      if (!res.ok || !payload?.success) {
        setEditError(payload?.error?.message || "Gagal memperbarui lead.");
        setSavingEdit(false);
        return;
      }

      setSavingEdit(false);
      setEditingLead(null);
      router.refresh();
    } catch {
      setEditError("Koneksi gagal. Coba lagi.");
      setSavingEdit(false);
    }
  };

  const handleCopyConsultLink = async () => {
    try {
      await navigator.clipboard.writeText(`${SITE_URL}/kontak`);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const filteredLeads = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    const base =
      tab === "due"
        ? leads.filter(
            (l) =>
              l.status === "NEW" ||
              l.status === "CONTACTED" ||
              (l.status === "SCHEDULED" &&
                Boolean(l.nextFollowUpAt) &&
                new Date(l.nextFollowUpAt!).getTime() <= Date.now())
          )
        : leads;
    if (!q) return base;
    return base.filter((l) =>
      `${l.name} ${l.phone ?? ""} ${l.refCode ?? ""} ${l.deviceType} ${l.serviceName} ${l.complaint}`
        .toLowerCase()
        .includes(q)
    );
  }, [leads, tab, search]);

  const totalPages = Math.max(1, Math.ceil(filteredLeads.length / PAGE_SIZE));
  const pagedLeads = filteredLeads.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const maxServiceLeads = Math.max(1, ...topServices.map((s) => s.leadCount));

  return (
    <section
      aria-label="Tabel operasional dan kesehatan layanan"
      className="overflow-hidden rounded-xl border border-[#dbe7e4] bg-white shadow-2xs"
    >
      {/* Clean 2-part Toolbar (No Horizontal Scrollbar Under Tabs!) */}
      <div className="flex flex-col gap-3 border-b border-slate-200/80 px-4 py-3.5 lg:flex-row lg:items-center lg:justify-between lg:px-5">
        <div
          role="tablist"
          aria-label="Tab data operasional"
          className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-[#eef4f2] p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === "all"}
            onClick={() => setTab("all")}
            className={`inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs transition-colors ${
              tab === "all"
                ? "bg-white font-semibold text-[#0b1220] shadow-2xs"
                : "font-medium text-slate-600 hover:text-[#0b1220]"
            }`}
          >
            <span>Semua Lead</span>
            <span className="rounded-full bg-[#0b1220] px-1.5 py-0.5 font-mono text-[10px] text-white">
              {leads.length}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={tab === "due"}
            onClick={() => setTab("due")}
            className={`inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs transition-colors ${
              tab === "due"
                ? "bg-white font-semibold text-[#0b1220] shadow-2xs"
                : "font-medium text-slate-600 hover:text-[#0b1220]"
            }`}
          >
            <span>Tindak Lanjut</span>
            <span className="rounded-full bg-amber-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-amber-800">
              {dueLeadsCount}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={tab === "chats"}
            onClick={() => setTab("chats")}
            className={`inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs transition-colors ${
              tab === "chats"
                ? "bg-white font-semibold text-[#0b1220] shadow-2xs"
                : "font-medium text-slate-600 hover:text-[#0b1220]"
            }`}
          >
            <span>Live Chat</span>
            <span
              className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                unreadChatsCount > 0
                  ? "bg-rose-100 text-rose-700"
                  : "bg-slate-200/80 text-slate-700"
              }`}
            >
              {unreadChatsCount > 0 ? unreadChatsCount : openChats.length}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={tab === "services"}
            onClick={() => setTab("services")}
            className={`inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs transition-colors ${
              tab === "services"
                ? "bg-white font-semibold text-[#0b1220] shadow-2xs"
                : "font-medium text-slate-600 hover:text-[#0b1220]"
            }`}
          >
            <span>Layanan &amp; SEO</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          {(tab === "all" || tab === "due") && (
            <div className="relative flex-1 sm:flex-initial">
              <IconSearch className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama, HP, layanan..."
                aria-label="Filter tabel lead"
                className="h-8 w-full rounded-lg border border-slate-200 bg-white pl-8 pr-2.5 text-xs text-[#0b1220] placeholder:text-slate-400 focus:border-[#0d9488] focus:outline-none focus:ring-2 focus:ring-[#0d9488]/20 sm:w-52"
              />
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              window.location.assign("/api/v1/admin/leads/export");
            }}
            className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
          >
            <IconDownload className="h-3.5 w-3.5 text-slate-500" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Tab Content */}
      {(tab === "all" || tab === "due") && (
        <>
          {pagedLeads.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
              <p className="text-sm font-semibold text-[#0b1220]">
                {search.trim()
                  ? "Tidak ada lead yang cocok dengan filter pencarian."
                  : tab === "due"
                    ? "Semua antrean tindak lanjut sudah beres."
                    : "Belum ada lead atau order yang tercatat."}
              </p>
              <p className="mt-1 max-w-md text-xs text-slate-500">
                {search.trim()
                  ? "Coba kata kunci lain atau hapus pencarian."
                  : "Sistem Auto-Capture aktif — setiap klik tombol WA, Live Chat CS, Diagnosa Cepat, dan Form Konsultasi otomatis masuk ke sini."}
              </p>
              {!search.trim() && (
                <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyConsultLink}
                    className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
                  >
                    {copiedLink ? (
                      <>
                        <IconCheck className="h-4 w-4 text-emerald-600" />
                        <span>Link Konsultasi Tersalin</span>
                      </>
                    ) : (
                      <>
                        <IconCopy className="h-4 w-4 text-slate-500" />
                        <span>Salin Link Form Konsultasi</span>
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <th scope="col" className="whitespace-nowrap px-5 py-3">
                      Pelanggan &amp; WA
                    </th>
                    <th scope="col" className="whitespace-nowrap px-4 py-3">
                      Perangkat &amp; Layanan
                    </th>
                    <th scope="col" className="whitespace-nowrap px-4 py-3">
                      Status
                    </th>
                    <th scope="col" className="whitespace-nowrap px-4 py-3 text-right">
                      Harga Deal
                    </th>
                    <th scope="col" className="whitespace-nowrap px-4 py-3">
                      Masuk
                    </th>
                    <th scope="col" className="whitespace-nowrap px-5 py-3 text-right">
                      Aksi
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pagedLeads.map((lead) => {
                    const validWa = lead.phone && isValidWhatsappNumber(lead.phone);
                    const waUrl = validWa
                      ? `https://wa.me/${normalizePhone(lead.phone!)}?text=${encodeURIComponent(
                          `Halo ${lead.name}, saya dari TechFixSoftware menindaklanjuti konsultasi untuk ${lead.deviceType}.`
                        )}`
                      : null;

                    return (
                      <tr
                        key={lead.id}
                        className="transition-colors hover:bg-teal-50/35"
                      >
                        <td className="whitespace-nowrap px-5 py-3">
                          <div className="flex items-center gap-1.5">
                            <Link
                              href={`/admin/leads?lead=${lead.id}`}
                              className="font-semibold text-[#0b1220] hover:text-[#0f766e] hover:underline"
                            >
                              {lead.name}
                            </Link>
                            {lead.source && LEAD_SOURCE_META[lead.source as LeadSourceValue] && (
                              <span
                                className={`rounded border px-1.5 py-0.5 font-mono text-[10px] font-medium ${
                                  LEAD_SOURCE_META[lead.source as LeadSourceValue].badgeClass
                                }`}
                              >
                                {LEAD_SOURCE_META[lead.source as LeadSourceValue].shortLabel}
                              </span>
                            )}
                          </div>
                          <div className="font-mono text-[11px] text-slate-500">
                            {lead.phone || (lead.refCode ? `Ref: ${lead.refCode}` : "—")}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="whitespace-nowrap font-medium text-slate-800">
                            {lead.deviceType} ·{" "}
                            <span className="font-semibold text-teal-800">{lead.serviceName}</span>
                          </div>
                          <div
                            className="max-w-[260px] truncate text-[11px] text-slate-500"
                            title={lead.complaint}
                          >
                            {lead.complaint}
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <StatusPill status={lead.status} />
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right font-mono font-semibold text-[#0b1220] tabular-nums">
                          {lead.agreedPrice && lead.agreedPrice > 0
                            ? formatRupiah(lead.agreedPrice)
                            : "—"}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 font-mono text-[11px] text-slate-500">
                          {formatShortDate(lead.createdAt)}
                        </td>
                        <td className="whitespace-nowrap px-5 py-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEdit(lead)}
                              className="inline-flex h-7 cursor-pointer items-center gap-1 whitespace-nowrap rounded-md border border-slate-200 bg-white px-2.5 text-[11px] font-medium text-slate-700 transition-colors hover:bg-slate-50"
                            >
                              <IconEdit className="h-3.5 w-3.5 text-slate-500" />
                              <span>Ubah</span>
                            </button>
                            {waUrl && (
                              <a
                                href={waUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex h-7 items-center gap-1 whitespace-nowrap rounded-md bg-emerald-600 px-2.5 text-[11px] font-semibold text-white transition-colors hover:bg-emerald-700"
                              >
                                <IconBrandWhatsapp className="h-3.5 w-3.5" />
                                <span>WA</span>
                              </a>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Table Footer Pagination */}
          <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/50 px-5 py-2.5 text-xs text-slate-500">
            <span>
              Menampilkan {pagedLeads.length} dari {filteredLeads.length} lead
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="cursor-pointer rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:text-slate-400"
              >
                Sebelumnya
              </button>
              <span className="px-1 font-mono text-[11px]">
                {page}/{totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="cursor-pointer rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:text-slate-400"
              >
                Berikutnya
              </button>
            </div>
          </div>
        </>
      )}

      {/* Tab: Live Chat CS */}
      {tab === "chats" && (
        <div>
          {openChats.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <p className="text-sm font-semibold text-[#0b1220]">
                Belum ada sesi Live Chat yang terbuka
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Sesi baru dari widget chat publik akan langsung tampil di sini beserta halaman
                asalnya.
              </p>
              <Link
                href="/admin/chats"
                className="mt-4 inline-flex h-8 items-center rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Buka Riwayat Inbox CS
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <th scope="col" className="whitespace-nowrap px-5 py-3">
                      Pengunjung
                    </th>
                    <th scope="col" className="whitespace-nowrap px-4 py-3">
                      Halaman Asal
                    </th>
                    <th scope="col" className="whitespace-nowrap px-4 py-3">
                      Status
                    </th>
                    <th scope="col" className="whitespace-nowrap px-4 py-3">
                      Aktivitas
                    </th>
                    <th scope="col" className="whitespace-nowrap px-5 py-3 text-right">
                      Aksi
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {openChats.map((chat) => (
                    <tr key={chat.id} className="transition-colors hover:bg-slate-50">
                      <td className="whitespace-nowrap px-5 py-3">
                        <span className="font-semibold text-[#0b1220]">{chat.customerName}</span>
                        <span className="ml-1.5 font-mono text-[11px] text-slate-400">
                          #{chat.shortCode}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className="block max-w-[260px] truncate font-mono text-[11px] text-teal-800"
                          title={chat.pagePath || "/"}
                        >
                          {chat.pagePath || "/"}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        {chat.unreadByAdmin > 0 ? (
                          <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-rose-700">
                            <span className="h-1.5 w-1.5 rounded-full bg-rose-600" />
                            {chat.unreadByAdmin} unread
                          </span>
                        ) : (
                          <span className="inline-flex items-center whitespace-nowrap rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 font-mono text-[11px] font-medium text-slate-600">
                            Terbaca
                          </span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-[11px] text-slate-500">
                        {formatShortDate(chat.lastMessageAt)}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3 text-right">
                        <Link
                          href={`/admin/chats?session=${chat.id}`}
                          className="inline-flex h-7 items-center whitespace-nowrap rounded-md bg-[#0b1220] px-3 text-[11px] font-semibold text-white transition-colors hover:bg-[#17263f]"
                        >
                          Buka Inbox
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Tab: Layanan & SEO Health */}
      {tab === "services" && (
        <div className="grid grid-cols-1 gap-6 p-5 lg:grid-cols-12">
          <div className="space-y-3.5 lg:col-span-7">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Top Layanan (30 Hari)
              </h3>
              <Link
                href="/admin/services"
                className="text-xs font-semibold text-[#0f766e] hover:underline"
              >
                Kelola layanan
              </Link>
            </div>
            {topServices.length === 0 ? (
              <p className="rounded-lg border border-dashed border-slate-200 bg-slate-50/70 p-4 text-xs text-slate-500">
                Belum ada lead masuk dalam 30 hari terakhir. Catat order WA untuk melihat layanan
                paling laris.
              </p>
            ) : (
              <div className="space-y-3">
                {topServices.map((svc) => {
                  const pct = Math.max(8, Math.round((svc.leadCount / maxServiceLeads) * 100));
                  return (
                    <div key={svc.serviceName} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="truncate font-semibold text-[#0b1220]">
                          {svc.serviceName}
                        </span>
                        <span className="shrink-0 whitespace-nowrap font-mono text-slate-600 tabular-nums">
                          {svc.leadCount} lead · {svc.doneCount} selesai ·{" "}
                          <strong className="text-teal-800">{formatRupiah(svc.revenue)}</strong>
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-teal-50">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#0d9488] to-[#2dd4bf]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-4 lg:col-span-5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Kesehatan Katalog &amp; SEO/GEO
            </h3>
            <ul className="divide-y divide-slate-200/70 text-xs">
              <li className="flex items-center justify-between py-2">
                <span className="text-slate-700">Layanan publik aktif</span>
                <Link
                  href="/admin/services"
                  className="font-mono font-semibold text-[#0b1220] hover:underline"
                >
                  {catalogHealth.activeServicesCount} layanan
                </Link>
              </li>
              <li className="flex items-center justify-between py-2">
                <span className="text-slate-700">Artikel terbit / draft</span>
                <Link
                  href="/admin/articles"
                  className="font-mono font-semibold text-[#0b1220] hover:underline"
                >
                  {catalogHealth.articlesCount} terbit · {catalogHealth.draftArticlesCount} draft
                </Link>
              </li>
              <li className="flex items-center justify-between py-2">
                <span className="text-slate-700">Artikel tanpa meta SEO</span>
                <span
                  className={`inline-flex items-center gap-1 font-mono font-semibold ${
                    catalogHealth.articlesMissingMetaCount > 0
                      ? "text-amber-700"
                      : "text-emerald-700"
                  }`}
                >
                  {catalogHealth.articlesMissingMetaCount > 0 ? (
                    <IconAlertCircle className="h-3.5 w-3.5" />
                  ) : (
                    <IconCheck className="h-3.5 w-3.5" />
                  )}
                  {catalogHealth.articlesMissingMetaCount} artikel
                </span>
              </li>
              <li className="flex items-center justify-between py-2">
                <span className="text-slate-700">Testimoni terkurasi</span>
                <Link
                  href="/admin/testimonials"
                  className="font-mono font-semibold text-[#0b1220] hover:underline"
                >
                  {catalogHealth.testimonialsCount} ulasan
                </Link>
              </li>
              <li className="flex items-center justify-between py-2">
                <span className="text-slate-700">Nomor WhatsApp aktif</span>
                <Link
                  href="/admin/settings"
                  className={`inline-flex items-center gap-1 font-mono font-semibold hover:underline ${
                    catalogHealth.whatsappConfigured ? "text-emerald-700" : "text-rose-700"
                  }`}
                >
                  {catalogHealth.whatsappConfigured ? "Aktif" : "Belum diset"}
                </Link>
              </li>
              <li className="flex items-center justify-between py-2">
                <span className="text-slate-700">Webhook WA Masuk (Layer B)</span>
                <Link
                  href="/admin/settings"
                  className={`inline-flex items-center gap-1 font-mono font-semibold hover:underline ${
                    catalogHealth.waWebhookConfigured ? "text-emerald-700" : "text-slate-500"
                  }`}
                >
                  {catalogHealth.waWebhookConfigured ? "Aktif" : "Siap pasang"}
                </Link>
              </li>
              <li className="flex items-center justify-between pt-2">
                <span className="text-slate-700">Entitas JSON-LD sameAs (GEO)</span>
                <span
                  className={`inline-flex items-center gap-1 font-mono font-semibold ${
                    catalogHealth.sameAsConfigured ? "text-emerald-700" : "text-amber-700"
                  }`}
                >
                  {catalogHealth.sameAsConfigured ? "Terpasang" : "Belum diset env"}
                </span>
              </li>
            </ul>
          </div>
        </div>
      )}

      {/* Quick Update Dialog (PATCH /api/v1/admin/leads/[id]) */}
      <dialog
        ref={editDialogRef}
        {...({ closedby: "any" } as Record<string, string>)}
        aria-labelledby="quick-edit-lead-title"
        onClose={() => {
          if (editDialogRef.current) editDialogRef.current.returnValue = "";
          setEditingLead(null);
        }}
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-xl border border-slate-200 bg-white p-0 text-[#0b1220] shadow-2xl"
      >
        {editingLead && (
          <>
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 bg-slate-50/80 px-5 py-4">
              <div className="min-w-0">
                <h1
                  id="quick-edit-lead-title"
                  className="truncate font-heading text-sm font-bold text-[#0b1220]"
                >
                  Update Status: {editingLead.name}
                </h1>
                <p className="mt-0.5 truncate text-xs text-slate-500">
                  {editingLead.deviceType} · {editingLead.serviceName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingLead(null)}
                aria-label="Tutup dialog update lead"
                className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200/70 hover:text-[#0b1220]"
              >
                <IconX className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4 bg-white p-5">
              {editError && (
                <div
                  role="alert"
                  className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800"
                >
                  {editError}
                </div>
              )}

              <div>
                <label htmlFor="qe-status" className="block text-xs font-semibold text-slate-700">
                  Status Penanganan
                </label>
                <select
                  id="qe-status"
                  autoFocus
                  disabled={savingEdit}
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value)}
                  className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-[#0b1220] focus:border-[#0d9488] focus:outline-none focus:ring-2 focus:ring-[#0d9488]/20"
                >
                  <option value="INQUIRY">INQUIRY (Tanya / Klik WA)</option>
                  <option value="NEW">NEW (Baru Masuk)</option>
                  <option value="CONTACTED">CONTACTED (Sudah Dihubungi)</option>
                  <option value="SCHEDULED">SCHEDULED (Terjadwal)</option>
                  <option value="DONE">DONE (Selesai — masuk Omzet)</option>
                  <option value="CANCELLED">CANCELLED (Batal)</option>
                </select>
              </div>

              <div>
                <label htmlFor="qe-price" className="block text-xs font-semibold text-slate-700">
                  Harga Deal (Rp)
                </label>
                <input
                  id="qe-price"
                  type="number"
                  min={0}
                  step={5000}
                  disabled={savingEdit}
                  value={editPrice}
                  onChange={(e) => setEditPrice(e.target.value)}
                  placeholder="75000"
                  className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono text-xs text-[#0b1220] focus:border-[#0d9488] focus:outline-none focus:ring-2 focus:ring-[#0d9488]/20"
                />
              </div>

              <div>
                <label htmlFor="qe-note" className="block text-xs font-semibold text-slate-700">
                  Catatan Internal
                </label>
                <textarea
                  id="qe-note"
                  rows={2}
                  disabled={savingEdit}
                  value={editNote}
                  onChange={(e) => setEditNote(e.target.value)}
                  placeholder="Catatan pengerjaan, metode remote, atau status pembayaran..."
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2.5 text-xs text-[#0b1220] focus:border-[#0d9488] focus:outline-none focus:ring-2 focus:ring-[#0d9488]/20"
                />
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                <Link
                  href={`/admin/leads?lead=${editingLead.id}`}
                  className="text-xs font-medium text-[#0f766e] hover:underline"
                >
                  Buka detail lengkap →
                </Link>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={savingEdit}
                    onClick={() => setEditingLead(null)}
                    className="h-9 cursor-pointer rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={savingEdit}
                    aria-busy={savingEdit}
                    className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-[#0b1220] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#17263f] disabled:opacity-50"
                  >
                    {savingEdit && <IconLoader2 className="h-3.5 w-3.5 animate-spin" />}
                    <span>{savingEdit ? "Menyimpan..." : "Simpan"}</span>
                  </button>
                </div>
              </div>
            </form>
          </>
        )}
      </dialog>
    </section>
  );
}
