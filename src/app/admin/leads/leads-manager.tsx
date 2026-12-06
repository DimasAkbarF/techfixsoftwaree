"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  updateLeadStatusAndNote,
  updateLeadDetails,
  deleteLead,
} from "./actions";
import type { AdminLeadsPageMetrics } from "@/lib/admin-data";
import { useAdminShell } from "@/components/admin/admin-shell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert } from "@/components/ui/alert";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";
import {
  IconUsers,
  IconCheck,
  IconDeviceMobile,
  IconLoader2,
  IconNotes,
  IconSearch,
  IconBrandWhatsapp,
  IconDownload,
  IconTrash,
  IconHistory,
  IconLink,
  IconCash,
  IconTrendingUp,
  IconEdit,
  IconReceipt,
  IconPrinter,
  IconStar,
  IconMessageCircle,
  IconShieldCheck,
  IconClockExclamation,
  IconCalendarEvent,
  IconLayoutKanban,
  IconTable,
  IconPlus,
  IconX,
} from "@tabler/icons-react";
import { LeadSource, LeadStatus, PaymentStatus, ServiceMode } from "@prisma/client";
import { formatRupiah } from "@/lib/phone";
import {
  renderTemplateVariables,
  type QuickTemplateItem,
} from "@/lib/template-utils";
import { LeadsKanban } from "./leads-kanban";
import {
  formatShortIdDate,
  formatWhatsAppReceipt,
  getTicketCode,
  LEAD_SOURCE_META,
  PAYMENT_METHOD_OPTIONS,
  PAYMENT_STATUS_META,
  SERVICE_MODE_LABELS,
  WARRANTY_PRESET_DAYS,
  type LeadSourceValue,
  type PaymentStatusValue,
  type ServiceModeValue,
} from "@/lib/service-receipt";

interface LeadActivityItem {
  id: string;
  kind: string;
  message: string;
  createdAt: Date | string;
}

export interface LeadItem {
  id: string;
  name: string;
  phone: string | null;
  deviceType: string;
  complaint: string;
  serviceId: string | null;
  status: LeadStatus;
  source: LeadSource;
  refCode: string | null;
  landingPage: string | null;
  serviceMode: ServiceMode;
  paymentStatus: PaymentStatus;
  paidAmount: number | null;
  paymentMethod: string | null;
  warrantyDays: number | null;
  warrantyUntil: Date | string | null;
  completedAt: Date | string | null;
  chatSessionId: string | null;
  adminNote: string | null;
  agreedPrice: number | null;
  nextFollowUpAt: Date | string | null;
  contactedAt: Date | string | null;
  createdAt: Date | string;
  updatedAt: Date | string;
  service?: { id: string; name: string; slug: string } | null;
  activities?: LeadActivityItem[];
}

interface LeadsManagerProps {
  initialItems: LeadItem[];
  pinnedLead: LeadItem | null;
  pagination: {
    page: number;
    perPage: number;
    total: number;
    totalPages: number;
  };
  metrics: AdminLeadsPageMetrics;
  initialFilters: {
    status: string;
    source: string;
    q: string;
    overdue: boolean;
    today: boolean;
  };
  services: Array<{ id: string; name: string }>;
  waTemplates: QuickTemplateItem[];
}

const STATUS_CONFIG: Record<
  LeadStatus,
  { label: string; variant: "default" | "success" | "warning" | "danger" | "secondary" }
> = {
  INQUIRY: { label: "KLIK WA / TANYA", variant: "secondary" },
  NEW: { label: "BARU MASUK", variant: "danger" },
  CONTACTED: { label: "DIHUBUNGI", variant: "secondary" },
  ANALYSING: { label: "PROSES ANALISA", variant: "secondary" },
  NEGOTIATING: { label: "NEGOSIASI HARGA", variant: "warning" },
  SCHEDULED: { label: "DIJADWALKAN", variant: "secondary" },
  DONE: { label: "SELESAI", variant: "success" },
  CANCELLED: { label: "BATAL", variant: "default" },
};

const ACTIVITY_LABEL: Record<string, string> = {
  STATUS: "Status",
  NOTE: "Catatan",
  FOLLOW_UP: "Jadwal",
  PRICE: "Harga",
  PAYMENT: "Pembayaran",
  WARRANTY: "Garansi",
  DETAILS: "Edit Data",
  AUTO_CAPTURE: "Auto-Capture",
};

function toLocalInput(value: Date | string | null) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 16);
}

function whatsappLink(lead: LeadItem, customText?: string) {
  if (!lead.phone) return null;
  const text =
    customText ||
    `Halo ${lead.name}, saya dari TechFixSoftware. Menindaklanjuti konsultasi servis ${lead.deviceType} yang Anda kirim.`;
  return `https://wa.me/${lead.phone}?text=${encodeURIComponent(text)}`;
}

export function LeadsManager({
  initialItems,
  pinnedLead,
  pagination,
  metrics,
  initialFilters,
  services,
  waTemplates,
}: LeadsManagerProps) {
  const router = useRouter();
  const { openManualOrder } = useAdminShell();

  const [leads, setLeads] = React.useState<LeadItem[]>(initialItems);
  const [selectedLead, setSelectedLead] = React.useState<LeadItem | null>(
    pinnedLead || initialItems[0] || null
  );
  const [searchInput, setSearchInput] = React.useState(initialFilters.q);
  const [updating, setUpdating] = React.useState(false);
  const [viewMode, setViewMode] = React.useState<"table" | "kanban">("table");
  const [kanbanDrawerOpen, setKanbanDrawerOpen] = React.useState(false);
  const [movingLeadId, setMovingLeadId] = React.useState<string | null>(null);
  const [selectedIds, setSelectedIds] = React.useState<string[]>([]);
  const [bulkBusy, setBulkBusy] = React.useState(false);
  const [bulkFeedback, setBulkFeedback] = React.useState<string | null>(null);

  // Ops form state
  const [noteText, setNoteText] = React.useState(selectedLead?.adminNote || "");
  const [followUpInput, setFollowUpInput] = React.useState(
    toLocalInput(selectedLead?.nextFollowUpAt ?? null)
  );
  const [agreedPriceInput, setAgreedPriceInput] = React.useState(
    selectedLead?.agreedPrice ? String(selectedLead.agreedPrice) : ""
  );
  const [serviceModeInput, setServiceModeInput] = React.useState<ServiceMode>(
    selectedLead?.serviceMode || "REMOTE"
  );
  const [paymentStatusInput, setPaymentStatusInput] = React.useState<PaymentStatus>(
    selectedLead?.paymentStatus || "UNPAID"
  );
  const [paidAmountInput, setPaidAmountInput] = React.useState(
    selectedLead?.paidAmount ? String(selectedLead.paidAmount) : ""
  );
  const [paymentMethodInput, setPaymentMethodInput] = React.useState(
    selectedLead?.paymentMethod || ""
  );
  const [warrantyDaysInput, setWarrantyDaysInput] = React.useState<number>(
    selectedLead?.warrantyDays || 0
  );

  // Core details inline editor state
  const [editingDetails, setEditingDetails] = React.useState(false);
  const [editName, setEditName] = React.useState("");
  const [editPhone, setEditPhone] = React.useState("");
  const [editDevice, setEditDevice] = React.useState("");
  const [editServiceId, setEditServiceId] = React.useState("");
  const [editComplaint, setEditComplaint] = React.useState("");

  const [feedbackMsg, setFeedbackMsg] = React.useState<string | null>(null);
  const [copiedTrackLink, setCopiedTrackLink] = React.useState(false);
  const [copiedReceipt, setCopiedReceipt] = React.useState(false);
  const [receiptDialogOpen, setReceiptDialogOpen] = React.useState(false);
  const receiptDialogRef = React.useRef<HTMLDialogElement>(null);

  // Hydrate view mode dari localStorage (Tabel vs Papan Antrean)
  React.useEffect(() => {
    try {
      const stored = window.localStorage.getItem("tfs_leads_view");
      if (stored === "kanban" || stored === "table") {
        setViewMode(stored);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const changeViewMode = (mode: "table" | "kanban") => {
    setViewMode(mode);
    if (mode === "table") setKanbanDrawerOpen(false);
    try {
      window.localStorage.setItem("tfs_leads_view", mode);
    } catch {
      // ignore
    }
  };

  // Sync saat server navigation berubah (filter / pagination)
  React.useEffect(() => {
    setLeads(initialItems);
    setSelectedIds([]);
    setSelectedLead((prev) => {
      if (pinnedLead) return pinnedLead;
      if (prev) {
        const match = initialItems.find((item) => item.id === prev.id);
        if (match) return match;
      }
      return initialItems[0] || null;
    });
  }, [initialItems, pinnedLead]);

  React.useEffect(() => {
    if (!kanbanDrawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setKanbanDrawerOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [kanbanDrawerOpen]);

  React.useEffect(() => {
    setSearchInput(initialFilters.q);
  }, [initialFilters.q]);

  React.useEffect(() => {
    setNoteText(selectedLead?.adminNote || "");
    setFollowUpInput(toLocalInput(selectedLead?.nextFollowUpAt ?? null));
    setAgreedPriceInput(selectedLead?.agreedPrice ? String(selectedLead.agreedPrice) : "");
    setServiceModeInput(selectedLead?.serviceMode || "REMOTE");
    setPaymentStatusInput(selectedLead?.paymentStatus || "UNPAID");
    setPaidAmountInput(selectedLead?.paidAmount ? String(selectedLead.paidAmount) : "");
    setPaymentMethodInput(selectedLead?.paymentMethod || "");
    setWarrantyDaysInput(selectedLead?.warrantyDays || 0);
    setEditingDetails(false);
    setFeedbackMsg(null);
    setCopiedTrackLink(false);
    setCopiedReceipt(false);
  }, [selectedLead]);

  React.useEffect(() => {
    const dialog = receiptDialogRef.current;
    if (!dialog) return;
    if (receiptDialogOpen && !dialog.open) {
      dialog.showModal();
    } else if (!receiptDialogOpen && dialog.open) {
      dialog.close();
    }
  }, [receiptDialogOpen]);

  const navigateWithFilters = (overrides: {
    page?: number;
    status?: string;
    source?: string;
    q?: string;
    overdue?: boolean;
    today?: boolean;
  }) => {
    const params = new URLSearchParams();
    const nextStatus = overrides.status ?? initialFilters.status;
    const nextSource = overrides.source ?? initialFilters.source;
    const nextQ = overrides.q ?? initialFilters.q;
    const nextOverdue = overrides.overdue ?? initialFilters.overdue;
    const nextToday = overrides.today ?? initialFilters.today;
    const nextPage = overrides.page ?? 1;

    if (nextStatus && nextStatus !== "ALL") params.set("status", nextStatus);
    if (nextSource && nextSource !== "ALL") params.set("source", nextSource);
    if (nextQ.trim()) params.set("q", nextQ.trim());
    if (nextOverdue) params.set("overdue", "1");
    else if (nextToday) params.set("today", "1");
    if (nextPage > 1) params.set("page", String(nextPage));

    const qs = params.toString();
    router.push(qs ? `/admin/leads?${qs}` : "/admin/leads");
  };

  const handleKanbanMoveStatus = async (leadId: string, nextStatus: LeadStatus) => {
    const prevLeads = leads;
    setMovingLeadId(leadId);
    setBulkFeedback(null);
    setLeads((prev) =>
      prev.map((item) => (item.id === leadId ? { ...item, status: nextStatus } : item))
    );
    setSelectedLead((prev) => (prev && prev.id === leadId ? { ...prev, status: nextStatus } : prev));

    const res = await updateLeadStatusAndNote(leadId, nextStatus);
    setMovingLeadId(null);

    if (res.success && res.data) {
      const updated = res.data as LeadItem;
      setLeads((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      setSelectedLead((prev) => (prev && prev.id === updated.id ? updated : prev));
      router.refresh();
    } else {
      setLeads(prevLeads);
      setBulkFeedback(res.error?.message || "Gagal memindahkan status lead.");
    }
  };

  const toggleRowSelection = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const allSelectedOnPage =
    leads.length > 0 && leads.every((item) => selectedIds.includes(item.id));

  const toggleSelectAllOnPage = () => {
    if (allSelectedOnPage) {
      setSelectedIds([]);
    } else {
      setSelectedIds(leads.map((item) => item.id));
    }
  };

  const handleBulkAction = async (
    action: "UPDATE_STATUS" | "DELETE",
    status?: LeadStatus
  ) => {
    if (selectedIds.length === 0 || bulkBusy) return;
    if (
      action === "DELETE" &&
      !window.confirm(
        `Hapus permanen ${selectedIds.length} lead terpilih? Tindakan ini tidak bisa dibatalkan.`
      )
    ) {
      return;
    }

    setBulkBusy(true);
    setBulkFeedback(null);
    try {
      const res = await fetch("/api/v1/admin/leads/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: selectedIds, action, status }),
      });
      const payload = (await res.json().catch(() => null)) as {
        success?: boolean;
        data?: { affected?: number };
        error?: { message?: string };
      } | null;

      if (!res.ok || !payload?.success) {
        setBulkFeedback(payload?.error?.message || "Gagal menjalankan aksi massal.");
        return;
      }

      const affected = payload.data?.affected ?? selectedIds.length;
      if (action === "DELETE") {
        const remaining = leads.filter((item) => !selectedIds.includes(item.id));
        setLeads(remaining);
        if (selectedLead && selectedIds.includes(selectedLead.id)) {
          setSelectedLead(remaining[0] || null);
        }
        setBulkFeedback(`${affected} lead dihapus permanen.`);
      } else if (status) {
        setLeads((prev) =>
          prev.map((item) => (selectedIds.includes(item.id) ? { ...item, status } : item))
        );
        if (selectedLead && selectedIds.includes(selectedLead.id)) {
          setSelectedLead({ ...selectedLead, status });
        }
        setBulkFeedback(`${affected} lead diubah ke ${STATUS_CONFIG[status].label}.`);
      }
      setSelectedIds([]);
      router.refresh();
    } catch {
      setBulkFeedback("Koneksi gagal saat menjalankan aksi massal.");
    } finally {
      setBulkBusy(false);
    }
  };

  const applyUpdated = (updated: LeadItem) => {
    setLeads((prev) => prev.map((l) => (l.id === updated.id ? updated : l)));
    setSelectedLead(updated);
    router.refresh();
  };

  const openDetailsEditor = () => {
    if (!selectedLead) return;
    setEditName(selectedLead.name);
    setEditPhone(selectedLead.phone || "");
    setEditDevice(selectedLead.deviceType);
    setEditServiceId(selectedLead.serviceId || "");
    setEditComplaint(selectedLead.complaint);
    setEditingDetails(true);
  };

  const handleSaveDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLead) return;
    setUpdating(true);
    setFeedbackMsg(null);

    const res = await updateLeadDetails(selectedLead.id, {
      name: editName,
      phone: editPhone.trim() || null,
      deviceType: editDevice,
      serviceId: editServiceId || null,
      complaint: editComplaint,
    });
    setUpdating(false);

    if (res.success && res.data) {
      applyUpdated(res.data as LeadItem);
      setEditingDetails(false);
      setFeedbackMsg("Data pelanggan & perangkat diperbarui.");
    } else {
      setFeedbackMsg(res.error?.message || "Gagal memperbarui data pelanggan.");
    }
  };

  const handleStatusChange = async (newStatus: LeadStatus) => {
    if (!selectedLead) return;
    setUpdating(true);
    setFeedbackMsg(null);

    const res = await updateLeadStatusAndNote(selectedLead.id, newStatus);
    setUpdating(false);

    if (res.success && res.data) {
      applyUpdated(res.data as LeadItem);
      setFeedbackMsg(`Status diubah ke ${STATUS_CONFIG[newStatus].label}`);
    } else {
      setFeedbackMsg(res.error?.message || "Gagal mengubah status.");
    }
  };

  const handleSaveNote = async () => {
    if (!selectedLead) return;
    setUpdating(true);
    setFeedbackMsg(null);

    const res = await updateLeadStatusAndNote(
      selectedLead.id,
      undefined,
      noteText.trim().length > 0 ? noteText.trim() : null
    );
    setUpdating(false);

    if (res.success && res.data) {
      applyUpdated(res.data as LeadItem);
      setFeedbackMsg("Catatan internal berhasil disimpan.");
    } else {
      setFeedbackMsg(res.error?.message || "Gagal menyimpan catatan.");
    }
  };

  const handleSaveOps = async () => {
    if (!selectedLead) return;
    setUpdating(true);
    setFeedbackMsg(null);

    const priceValue = agreedPriceInput.trim();
    const paidValue = paidAmountInput.trim();
    const res = await updateLeadStatusAndNote(selectedLead.id, undefined, undefined, {
      nextFollowUpAt: followUpInput ? new Date(followUpInput).toISOString() : null,
      agreedPrice: priceValue ? Number(priceValue) : null,
      serviceMode: serviceModeInput,
      paymentStatus: paymentStatusInput,
      paidAmount:
        paymentStatusInput === "UNPAID"
          ? null
          : paidValue
            ? Number(paidValue)
            : null,
      paymentMethod:
        paymentStatusInput === "UNPAID" ? null : paymentMethodInput.trim() || null,
      warrantyDays: warrantyDaysInput > 0 ? warrantyDaysInput : null,
    });
    setUpdating(false);

    if (res.success && res.data) {
      applyUpdated(res.data as LeadItem);
      setFeedbackMsg("Jadwal, pembayaran, mode servis & garansi tersimpan.");
    } else {
      setFeedbackMsg(res.error?.message || "Gagal menyimpan detail operasional.");
    }
  };

  const handleDelete = async () => {
    if (!selectedLead) return;
    if (
      !window.confirm(
        `Hapus permanen lead "${selectedLead.name}"? Data pelanggan dan riwayatnya ikut terhapus.`
      )
    ) {
      return;
    }

    setUpdating(true);
    const res = await deleteLead(selectedLead.id);
    setUpdating(false);

    if (res.success) {
      const remaining = leads.filter((l) => l.id !== selectedLead.id);
      setLeads(remaining);
      setSelectedLead(remaining[0] || null);
      setFeedbackMsg("Lead dihapus.");
      router.refresh();
    } else {
      setFeedbackMsg(res.error?.message || "Gagal menghapus lead.");
    }
  };

  const statusTabs: Array<{ id: string; label: string }> = [
    { id: "ALL", label: `Semua (${metrics.countsByStatus.ALL})` },
    { id: "INQUIRY", label: `Klik WA (${metrics.countsByStatus.INQUIRY})` },
    { id: "NEW", label: `Baru (${metrics.countsByStatus.NEW})` },
    { id: "CONTACTED", label: `Dihubungi (${metrics.countsByStatus.CONTACTED})` },
    { id: "ANALYSING", label: `Analisa (${metrics.countsByStatus.ANALYSING})` },
    { id: "NEGOTIATING", label: `Negosiasi (${metrics.countsByStatus.NEGOTIATING})` },
    { id: "SCHEDULED", label: `Dijadwalkan (${metrics.countsByStatus.SCHEDULED})` },
    { id: "DONE", label: `Selesai (${metrics.countsByStatus.DONE})` },
    { id: "CANCELLED", label: `Batal (${metrics.countsByStatus.CANCELLED})` },
  ];

  const waLink = selectedLead ? whatsappLink(selectedLead) : null;
  const origin =
    typeof window !== "undefined" ? window.location.origin : "https://techfixsoftware.web.id";
  const trackingUrl = selectedLead
    ? `${origin}/cek-servis?ticket=${getTicketCode(selectedLead.id)}`
    : "";
  const quickTemplates = selectedLead
    ? waTemplates.map((tpl) => ({
        id: tpl.id,
        label: tpl.label,
        text: renderTemplateVariables(tpl.text, {
          nama: selectedLead.name,
          device: selectedLead.deviceType,
          tiket: getTicketCode(selectedLead.id),
          link_status: trackingUrl,
        }),
      }))
    : [];

  const receiptText = selectedLead
    ? formatWhatsAppReceipt(
        {
          id: selectedLead.id,
          name: selectedLead.name,
          phone: selectedLead.phone,
          deviceType: selectedLead.deviceType,
          complaint: selectedLead.complaint,
          serviceName: selectedLead.service?.name || "Konsultasi Servis Software",
          status: selectedLead.status,
          serviceMode: selectedLead.serviceMode as ServiceModeValue,
          agreedPrice: selectedLead.agreedPrice,
          paymentStatus: selectedLead.paymentStatus as PaymentStatusValue,
          paidAmount: selectedLead.paidAmount,
          paymentMethod: selectedLead.paymentMethod,
          warrantyDays: selectedLead.warrantyDays,
          warrantyUntil: selectedLead.warrantyUntil,
          completedAt: selectedLead.completedAt,
          createdAt: selectedLead.createdAt,
        },
        origin
      )
    : "";

  const handleCopyTrackLink = async () => {
    if (!trackingUrl) return;
    try {
      await navigator.clipboard.writeText(trackingUrl);
      setCopiedTrackLink(true);
      window.setTimeout(() => setCopiedTrackLink(false), 2000);
    } catch {
      setFeedbackMsg("Gagal menyalin link status.");
    }
  };

  const handleCopyReceipt = async () => {
    if (!receiptText) return;
    try {
      await navigator.clipboard.writeText(receiptText);
      setCopiedReceipt(true);
      window.setTimeout(() => setCopiedReceipt(false), 2000);
    } catch {
      setFeedbackMsg("Gagal menyalin nota WA.");
    }
  };

  const isOverdue =
    selectedLead?.nextFollowUpAt &&
    new Date(selectedLead.nextFollowUpAt).getTime() < Date.now() &&
    selectedLead.status !== "DONE" &&
    selectedLead.status !== "CANCELLED";

  return (
    <div className="space-y-6">
      {/* Bar metrik akurat dari seluruh database (bukan slice 100) */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
          <div className="flex items-center justify-between text-xs text-[var(--color-muted)]">
            <span>Total Tercatat</span>
            <IconUsers className="h-4 w-4 text-[var(--color-muted)]" />
          </div>
          <div className="mt-1.5 font-heading text-2xl font-bold text-[var(--color-primary)]">
            {metrics.total}
          </div>
          <div className="mt-0.5 text-[11px] text-[var(--color-muted)]">
            {metrics.activeCount} aktif · {metrics.inquiriesCount} klik/tanya WA
          </div>
        </div>

        <div className="rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
          <div className="flex items-center justify-between text-xs text-[var(--color-muted)]">
            <span>Conversion Rate</span>
            <IconTrendingUp className="h-4 w-4 text-[var(--color-accent)]" />
          </div>
          <div className="mt-1.5 font-heading text-2xl font-bold text-[var(--color-primary)]">
            {metrics.conversionRate}%
          </div>
          <div className="mt-0.5 text-[11px] text-[var(--color-muted)]">
            {metrics.doneCount} selesai dari {metrics.confirmedTotal} lead terkonfirmasi
          </div>
        </div>

        <div className="rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
          <div className="flex items-center justify-between text-xs text-[var(--color-muted)]">
            <span>Omzet Selesai (Bulan Ini)</span>
            <IconCash className="h-4 w-4 text-[var(--color-accent)]" />
          </div>
          <div className="mt-1.5 font-heading text-xl font-bold text-[var(--color-primary)] truncate">
            {formatRupiah(metrics.monthlyRevenueDone)}
          </div>
          <div className="mt-0.5 text-[11px] text-[var(--color-muted)]">
            Hanya status DONE (berbasis tanggal selesai)
          </div>
        </div>

        <div className="rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
          <div className="flex items-center justify-between text-xs text-[var(--color-muted)]">
            <span>Pipeline &amp; Akumulasi</span>
            <IconCash className="h-4 w-4 text-[var(--color-muted)]" />
          </div>
          <div className="mt-1.5 font-heading text-xl font-bold text-[var(--color-primary)] truncate">
            {formatRupiah(metrics.scheduledPipeline)}
          </div>
          <div className="mt-0.5 text-[11px] text-[var(--color-muted)]">
            Total DONE: {formatRupiah(metrics.totalRevenueDone)}
          </div>
        </div>
      </div>

      {/* Toolbar: status tabs + overdue + agenda hari ini + filter sumber + search + view switcher + ekspor */}
      <div className="space-y-3 border-b border-[var(--color-border)] pb-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {statusTabs.map((tab) => {
            const active =
              !initialFilters.overdue && !initialFilters.today && initialFilters.status === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() =>
                  navigateWithFilters({ status: tab.id, overdue: false, today: false, page: 1 })
                }
                className={`px-3 py-1.5 text-xs font-medium rounded-[var(--radius)] transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? "bg-[var(--color-primary)] text-white"
                    : "bg-[var(--color-surface)] border border-[var(--color-border)] text-[var(--color-fg)] hover:bg-[#F1F4F6]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}

          <button
            type="button"
            onClick={() =>
              navigateWithFilters({
                status: "ALL",
                overdue: !initialFilters.overdue,
                today: false,
                page: 1,
              })
            }
            className={`inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-[var(--radius)] transition-colors whitespace-nowrap cursor-pointer ${
              initialFilters.overdue
                ? "bg-rose-600 text-white"
                : "border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
            }`}
          >
            <IconClockExclamation className="h-3.5 w-3.5" />
            <span>Terlambat ({metrics.overdueCount})</span>
          </button>

          <button
            type="button"
            onClick={() =>
              navigateWithFilters({
                status: "ALL",
                overdue: false,
                today: !initialFilters.today,
                page: 1,
              })
            }
            className={`inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-[var(--radius)] transition-colors whitespace-nowrap cursor-pointer ${
              initialFilters.today
                ? "bg-[#0f766e] text-white"
                : "border border-teal-200 bg-teal-50 text-teal-800 hover:bg-teal-100"
            }`}
          >
            <IconCalendarEvent className="h-3.5 w-3.5" />
            <span>Agenda Hari Ini ({metrics.todayCount})</span>
          </button>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              navigateWithFilters({ q: searchInput, page: 1 });
            }}
            className="flex flex-1 flex-wrap items-center gap-2"
          >
            <div className="relative flex-1 min-w-[200px] max-w-sm">
              <IconSearch className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-muted)]" />
              <Input
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Cari nama, WA, device, atau Ref WA-XXXX..."
                className="h-9 pl-8 text-xs"
              />
            </div>

            <select
              aria-label="Filter sumber lead"
              value={initialFilters.source}
              onChange={(e) => navigateWithFilters({ source: e.target.value, page: 1 })}
              className="h-9 rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 text-xs text-[var(--color-fg)] focus:border-[var(--color-accent)] focus:outline-none"
            >
              <option value="ALL">Semua Sumber</option>
              {(Object.keys(LEAD_SOURCE_META) as LeadSourceValue[]).map((key) => (
                <option key={key} value={key}>
                  {LEAD_SOURCE_META[key].label}
                </option>
              ))}
            </select>

            <Button type="submit" variant="outline" size="sm" className="h-9">
              Cari
            </Button>

            {(initialFilters.q ||
              initialFilters.source !== "ALL" ||
              initialFilters.overdue ||
              initialFilters.today ||
              initialFilters.status !== "ALL") && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput("");
                  router.push("/admin/leads");
                }}
                className="cursor-pointer text-xs font-semibold text-[var(--color-secondary)] hover:underline px-1"
              >
                Reset
              </button>
            )}
          </form>

          <div className="flex flex-wrap items-center gap-2">
            {/* Switcher Tampilan: Tabel vs Papan Antrean (Kanban) */}
            <div
              role="group"
              aria-label="Mode tampilan leads"
              className="inline-flex h-9 items-center rounded-[var(--radius)] border border-[var(--color-border)] bg-[#eef3f1] p-0.5"
            >
              <button
                type="button"
                onClick={() => changeViewMode("table")}
                aria-pressed={viewMode === "table"}
                className={`inline-flex h-7 cursor-pointer items-center gap-1 rounded px-2.5 text-xs font-medium transition-colors ${
                  viewMode === "table"
                    ? "bg-white font-semibold text-[var(--color-primary)] shadow-2xs"
                    : "text-slate-600 hover:text-[var(--color-primary)]"
                }`}
              >
                <IconTable className="h-3.5 w-3.5" />
                <span>Tabel</span>
              </button>
              <button
                type="button"
                onClick={() => changeViewMode("kanban")}
                aria-pressed={viewMode === "kanban"}
                className={`inline-flex h-7 cursor-pointer items-center gap-1 rounded px-2.5 text-xs font-medium transition-colors ${
                  viewMode === "kanban"
                    ? "bg-white font-semibold text-[var(--color-primary)] shadow-2xs"
                    : "text-slate-600 hover:text-[var(--color-primary)]"
                }`}
              >
                <IconLayoutKanban className="h-3.5 w-3.5" />
                <span>Papan Antrean</span>
              </button>
            </div>

            <a
              href="/api/v1/admin/leads/export"
              download
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-xs font-medium text-[var(--color-fg)] hover:bg-[#F1F4F6]"
            >
              <IconDownload className="h-4 w-4" />
              Ekspor CSV
            </a>
            <button
              type="button"
              onClick={() => openManualOrder()}
              title="Fallback input manual (mis. order telepon/offline tanpa chat)"
              className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1 rounded-[var(--radius)] border border-dashed border-[var(--color-border)] bg-white px-2.5 text-xs font-medium text-[var(--color-muted)] transition-colors hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]"
            >
              <IconPlus className="h-3.5 w-3.5" />
              <span>Input Manual</span>
            </button>
          </div>
        </div>
      </div>

      {bulkFeedback && (
        <Alert variant={bulkFeedback.includes("Gagal") ? "danger" : "success"}>
          <span>{bulkFeedback}</span>
        </Alert>
      )}

      {/* Bulk Action Bar (hanya muncul saat ada lead yang dicentang di mode Tabel) */}
      {viewMode === "table" && selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius)] border border-[#0b1220] bg-[#0b1220] px-4 py-2.5 text-xs text-white">
          <div className="flex items-center gap-2">
            <span className="font-mono font-bold tabular-nums">{selectedIds.length}</span>
            <span>lead dipilih</span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              disabled={bulkBusy}
              onClick={() => void handleBulkAction("UPDATE_STATUS", "CONTACTED")}
              className="cursor-pointer rounded-md bg-white/15 px-2.5 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-white/25 disabled:opacity-50"
            >
              Tandai Dihubungi
            </button>
            <button
              type="button"
              disabled={bulkBusy}
              onClick={() => void handleBulkAction("UPDATE_STATUS", "DONE")}
              className="cursor-pointer rounded-md bg-emerald-600 px-2.5 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-emerald-500 disabled:opacity-50"
            >
              Tandai Selesai
            </button>
            <button
              type="button"
              disabled={bulkBusy}
              onClick={() => void handleBulkAction("UPDATE_STATUS", "CANCELLED")}
              className="cursor-pointer rounded-md bg-white/15 px-2.5 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-white/25 disabled:opacity-50"
            >
              Batalkan
            </button>
            <button
              type="button"
              disabled={bulkBusy}
              onClick={() => void handleBulkAction("DELETE")}
              className="cursor-pointer rounded-md bg-rose-600 px-2.5 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-rose-500 disabled:opacity-50"
            >
              Hapus Terpilih
            </button>
            <button
              type="button"
              disabled={bulkBusy}
              onClick={() => setSelectedIds([])}
              className="cursor-pointer rounded-md px-2 py-1.5 text-[11px] text-slate-300 hover:text-white"
            >
              Batal Pilih
            </button>
          </div>
        </div>
      )}

      {/* Master / Detail Split (atau Kanban Full-Width + Slide-Over Detail) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Master List (Col 7/12 di mode Tabel, Full 12/12 di mode Kanban) */}
        <div className={viewMode === "kanban" ? "lg:col-span-12 space-y-4" : "lg:col-span-7 space-y-4"}>
          {leads.length === 0 ? (
            <div className="border border-dashed border-[var(--color-border)] rounded-[var(--radius)] p-12 text-center bg-[var(--color-surface)]">
              <IconUsers className="w-10 h-10 text-[var(--color-muted)] mx-auto mb-3" />
              <h3 className="font-heading text-base font-semibold text-[var(--color-primary)] mb-1">
                {metrics.total === 0 ? "Belum ada data lead" : "Tidak ada lead yang cocok"}
              </h3>
              <p className="text-xs text-[var(--color-muted)]">
                {metrics.total === 0
                  ? "Sistem Auto-Capture aktif — klik WA, Live Chat CS, Diagnosa, dan Form Konsultasi akan otomatis muncul di sini."
                  : "Ubah kata kunci pencarian atau filter status/sumber."}
              </p>
            </div>
          ) : (
            <>
              {viewMode === "kanban" ? (
                <LeadsKanban
                  leads={leads}
                  selectedLeadId={selectedLead?.id ?? null}
                  movingLeadId={movingLeadId}
                  onSelectLead={(lead) => {
                    setSelectedLead(lead);
                    setKanbanDrawerOpen(true);
                  }}
                  onMoveLeadStatus={handleKanbanMoveStatus}
                />
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-9 pr-0">
                        <input
                          type="checkbox"
                          aria-label="Pilih semua lead di halaman ini"
                          checked={allSelectedOnPage}
                          onChange={toggleSelectAllOnPage}
                          className="h-4 w-4 cursor-pointer rounded border-slate-300 accent-[#0f766e]"
                        />
                      </TableHead>
                      <TableHead>Pelanggan &amp; Sumber</TableHead>
                      <TableHead>Layanan &amp; Bayar</TableHead>
                      <TableHead className="text-center">Status</TableHead>
                      <TableHead className="text-right">Waktu</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {leads.map((lead) => {
                      const isSelected = selectedLead?.id === lead.id;
                      const isChecked = selectedIds.includes(lead.id);
                      const cfg = STATUS_CONFIG[lead.status] || {
                        label: lead.status,
                        variant: "default",
                      };
                      const srcMeta = LEAD_SOURCE_META[lead.source as LeadSourceValue];
                      const payMeta = PAYMENT_STATUS_META[lead.paymentStatus as PaymentStatusValue];
                      const overdue =
                        lead.nextFollowUpAt &&
                        new Date(lead.nextFollowUpAt).getTime() < Date.now() &&
                        lead.status !== "DONE" &&
                        lead.status !== "CANCELLED";

                      return (
                        <TableRow
                          key={lead.id}
                          onClick={() => setSelectedLead(lead)}
                          className={`cursor-pointer ${
                            isSelected ? "bg-[#F1F4F6] border-l-4 border-l-[var(--color-accent)]" : ""
                          }`}
                        >
                          <TableCell
                            className="w-9 pr-0"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <input
                              type="checkbox"
                              aria-label={`Pilih lead ${lead.name}`}
                              checked={isChecked}
                              onChange={() => toggleRowSelection(lead.id)}
                              className="h-4 w-4 cursor-pointer rounded border-slate-300 accent-[#0f766e]"
                            />
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-medium text-[var(--color-primary)]">
                                {lead.name}
                              </span>
                              {srcMeta && (
                                <span
                                  className={`rounded border px-1.5 py-0.5 font-mono text-[10px] font-medium ${srcMeta.badgeClass}`}
                                >
                                  {srcMeta.shortLabel}
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-[var(--color-muted)] flex items-center gap-1 mt-0.5">
                              <IconDeviceMobile className="w-3.5 h-3.5 shrink-0" />
                              <span className="truncate max-w-[200px]">{lead.deviceType}</span>
                            </div>
                            <div className="text-[11px] font-mono text-[var(--color-muted)]">
                              {lead.phone || (lead.refCode ? `Ref: ${lead.refCode}` : "Belum ada WA")}
                            </div>
                            {overdue && (
                              <span className="mt-1 inline-block text-[10px] font-semibold text-[var(--color-danger)]">
                                Follow-up terlambat
                              </span>
                            )}
                          </TableCell>
                          <TableCell>
                            <div className="text-xs text-[var(--color-secondary)] font-medium">
                              {lead.service?.name || "Konsultasi Umum"}
                            </div>
                            <div className="mt-1 flex flex-wrap items-center gap-1">
                              {lead.agreedPrice && lead.agreedPrice > 0 ? (
                                <span className="font-mono text-[11px] font-semibold text-[var(--color-primary)]">
                                  {formatRupiah(lead.agreedPrice)}
                                </span>
                              ) : null}
                              {lead.paymentStatus !== "UNPAID" && payMeta && (
                                <span
                                  className={`rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold ${payMeta.badgeClass}`}
                                >
                                  {payMeta.label}
                                </span>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="text-center">
                            <Badge variant={cfg.variant}>{cfg.label}</Badge>
                          </TableCell>
                          <TableCell
                            className="text-right font-mono text-xs text-[var(--color-muted)]"
                            suppressHydrationWarning
                          >
                            {new Date(lead.createdAt).toLocaleDateString("id-ID", {
                              day: "numeric",
                              month: "short",
                            })}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              )}

              {/* Server-Side Pagination */}
              <div className="flex items-center justify-between rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-2.5 text-xs text-[var(--color-muted)]">
                <span>
                  Halaman <strong className="text-[var(--color-primary)]">{pagination.page}</strong> dari{" "}
                  <strong className="text-[var(--color-primary)]">{pagination.totalPages}</strong> (
                  {pagination.total} data cocok)
                </span>
                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={pagination.page <= 1}
                    onClick={() => navigateWithFilters({ page: pagination.page - 1 })}
                  >
                    Sebelumnya
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={pagination.page >= pagination.totalPages}
                    onClick={() => navigateWithFilters({ page: pagination.page + 1 })}
                  >
                    Berikutnya
                  </Button>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Backdrop saat Detail Panel dibuka sebagai drawer di mode Kanban */}
        {viewMode === "kanban" && kanbanDrawerOpen && (
          <div
            aria-hidden="true"
            onClick={() => setKanbanDrawerOpen(false)}
            className="fixed inset-0 z-30 bg-[#0b1220]/35 backdrop-blur-[1px]"
          />
        )}

        {/* Detail Panel (Col 5/12 di mode Tabel, atau Slide-Over Drawer di mode Kanban) */}
        <div
          className={
            viewMode === "kanban"
              ? kanbanDrawerOpen
                ? "fixed inset-y-0 right-0 z-40 w-full max-w-lg overflow-y-auto border-l border-[var(--color-border)] bg-[var(--color-surface)] p-6 space-y-5 shadow-2xl"
                : "hidden"
              : "lg:col-span-5 border border-[var(--color-border)] bg-[var(--color-surface)] rounded-[var(--radius)] p-6 space-y-5 lg:sticky lg:top-8"
          }
        >
          {viewMode === "kanban" && kanbanDrawerOpen && (
            <div className="flex items-center justify-between border-b border-[var(--color-border)] pb-3">
              <span className="text-xs font-semibold text-[var(--color-primary)]">
                Detail &amp; Edit Order
              </span>
              <button
                type="button"
                onClick={() => setKanbanDrawerOpen(false)}
                aria-label="Tutup panel detail lead"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              >
                <IconX className="h-4 w-4" />
              </button>
            </div>
          )}
          {selectedLead ? (
            <>
              <div className="flex items-start justify-between gap-2 border-b border-[var(--color-border)] pb-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] uppercase font-semibold tracking-wider text-[var(--color-muted)]">
                      Detail Lead
                    </span>
                    {LEAD_SOURCE_META[selectedLead.source as LeadSourceValue] && (
                      <span
                        className={`rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                          LEAD_SOURCE_META[selectedLead.source as LeadSourceValue].badgeClass
                        }`}
                      >
                        {LEAD_SOURCE_META[selectedLead.source as LeadSourceValue].label}
                      </span>
                    )}
                  </div>
                  <h3 className="font-heading text-xl font-bold text-[var(--color-primary)] mt-1 truncate">
                    {selectedLead.name}
                  </h3>
                  <div className="text-xs text-[var(--color-muted)] mt-1 flex flex-wrap items-center gap-1.5">
                    <span>
                      Tiket:{" "}
                      <span className="font-mono font-semibold text-[var(--color-primary)]">
                        #{getTicketCode(selectedLead.id)}
                      </span>
                    </span>
                    {selectedLead.refCode && (
                      <span className="rounded bg-[#eef4f2] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#0f766e]">
                        {selectedLead.refCode}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={handleCopyTrackLink}
                      className="inline-flex cursor-pointer items-center gap-1 rounded border border-[var(--color-border)] bg-[#F9FAFB] px-2 py-0.5 text-[11px] font-medium text-[var(--color-primary)] hover:bg-[#F1F4F6]"
                    >
                      {copiedTrackLink ? (
                        <>
                          <IconCheck className="h-3 w-3 text-[#15803D]" />
                          <span>Tersalin</span>
                        </>
                      ) : (
                        <>
                          <IconLink className="h-3 w-3" />
                          <span>Link Cek Servis</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => (editingDetails ? setEditingDetails(false) : openDetailsEditor())}
                      className="inline-flex cursor-pointer items-center gap-1 rounded border border-[var(--color-border)] bg-white px-2 py-0.5 text-[11px] font-medium text-[var(--color-primary)] hover:bg-[#F1F4F6]"
                    >
                      <IconEdit className="h-3 w-3" />
                      <span>{editingDetails ? "Batal Edit" : "Edit Data"}</span>
                    </button>
                  </div>
                </div>
                <Badge
                  variant={STATUS_CONFIG[selectedLead.status]?.variant || "default"}
                >
                  {STATUS_CONFIG[selectedLead.status]?.label}
                </Badge>
              </div>

              {feedbackMsg && (
                <Alert variant={feedbackMsg.includes("Gagal") ? "danger" : "success"}>
                  <span>{feedbackMsg}</span>
                </Alert>
              )}

              {/* Inline Edit Data Pelanggan & Perangkat */}
              {editingDetails ? (
                <form
                  onSubmit={handleSaveDetails}
                  className="space-y-3 rounded-[var(--radius)] border border-teal-200 bg-teal-50/40 p-4 text-xs"
                >
                  <p className="font-semibold text-[#0b1220]">
                    Edit Data Pelanggan &amp; Perangkat
                  </p>
                  <div className="space-y-1">
                    <Label htmlFor="edit-lead-name">Nama Pelanggan *</Label>
                    <Input
                      id="edit-lead-name"
                      required
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      disabled={updating}
                      className="h-9 bg-white text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="edit-lead-phone">Nomor WhatsApp</Label>
                    <Input
                      id="edit-lead-phone"
                      value={editPhone}
                      onChange={(e) => setEditPhone(e.target.value)}
                      placeholder="0812xxxxxxxx"
                      disabled={updating}
                      className="h-9 bg-white font-mono text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="edit-lead-device">Tipe Perangkat Android *</Label>
                    <Input
                      id="edit-lead-device"
                      required
                      value={editDevice}
                      onChange={(e) => setEditDevice(e.target.value)}
                      disabled={updating}
                      className="h-9 bg-white text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="edit-lead-service">Layanan Terkait</Label>
                    <select
                      id="edit-lead-service"
                      value={editServiceId}
                      onChange={(e) => setEditServiceId(e.target.value)}
                      disabled={updating}
                      className="flex h-9 w-full rounded-[var(--radius)] border border-[var(--color-border)] bg-white px-2.5 text-xs"
                    >
                      <option value="">Konsultasi Umum</option>
                      {services.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="edit-lead-complaint">Keluhan *</Label>
                    <Textarea
                      id="edit-lead-complaint"
                      required
                      rows={3}
                      value={editComplaint}
                      onChange={(e) => setEditComplaint(e.target.value)}
                      disabled={updating}
                      className="bg-white text-xs"
                    />
                  </div>
                  <div className="flex justify-end gap-2 pt-1">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setEditingDetails(false)}
                    >
                      Batal
                    </Button>
                    <Button type="submit" size="sm" variant="secondary" disabled={updating}>
                      {updating ? "Menyimpan..." : "Simpan Perubahan"}
                    </Button>
                  </div>
                </form>
              ) : (
                /* Data Perangkat & Keluhan */
                <div className="space-y-3 text-sm">
                  {selectedLead.landingPage && (
                    <div className="flex items-center justify-between rounded bg-[#F9FAFB] px-2.5 py-1.5 text-[11px] text-[var(--color-muted)]">
                      <span>
                        Halaman asal:{" "}
                        <code className="font-mono text-[var(--color-primary)]">
                          {selectedLead.landingPage}
                        </code>
                      </span>
                      {selectedLead.chatSessionId && (
                        <Link
                          href={`/admin/chats?session=${selectedLead.chatSessionId}`}
                          className="inline-flex items-center gap-1 font-semibold text-[#0f766e] hover:underline"
                        >
                          <IconMessageCircle className="h-3.5 w-3.5" />
                          <span>Buka Chat</span>
                        </Link>
                      )}
                    </div>
                  )}

                  {!selectedLead.landingPage && selectedLead.chatSessionId && (
                    <Link
                      href={`/admin/chats?session=${selectedLead.chatSessionId}`}
                      className="inline-flex items-center gap-1.5 rounded border border-teal-200 bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-800 hover:bg-teal-100"
                    >
                      <IconMessageCircle className="h-3.5 w-3.5" />
                      <span>Buka Riwayat Live Chat</span>
                    </Link>
                  )}

                  <div>
                    <span className="text-xs text-[var(--color-muted)] font-medium">
                      Nomor WhatsApp:
                    </span>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[var(--color-fg)]">
                        {selectedLead.phone || "Belum tercatat (klik Edit Data untuk melengkapi)"}
                      </span>
                      {waLink && (
                        <a
                          href={waLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex h-8 items-center gap-1.5 rounded-[var(--radius)] bg-[var(--color-success)] px-2.5 text-xs font-medium text-white hover:brightness-110"
                        >
                          <IconBrandWhatsapp className="h-4 w-4" />
                          Chat
                        </a>
                      )}
                    </div>
                    {selectedLead.phone && (
                      <div className="mt-2.5 space-y-1.5">
                        <span className="text-[11px] font-medium text-[var(--color-muted)]">
                          Template Balasan Cepat WA:
                        </span>
                        <div className="grid grid-cols-2 gap-1.5">
                          {quickTemplates.map((tpl) => {
                            const href = whatsappLink(selectedLead, tpl.text);
                            if (!href) return null;
                            return (
                              <a
                                key={tpl.id}
                                href={href}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center justify-center gap-1 rounded-[var(--radius)] border border-[var(--color-border)] bg-[#F9FAFB] px-2 py-1.5 text-[11px] font-medium text-[var(--color-primary)] transition-colors hover:border-[var(--color-accent)] hover:bg-emerald-50/50"
                              >
                                <IconBrandWhatsapp className="h-3.5 w-3.5 shrink-0 text-[#15803D]" />
                                <span className="truncate">{tpl.label}</span>
                              </a>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <span className="text-xs text-[var(--color-muted)] font-medium">
                        Tipe Perangkat:
                      </span>
                      <div className="font-semibold text-[var(--color-fg)]">
                        {selectedLead.deviceType}
                      </div>
                    </div>
                    <div>
                      <span className="text-xs text-[var(--color-muted)] font-medium">
                        Layanan:
                      </span>
                      <div className="text-[var(--color-fg)]">
                        {selectedLead.service?.name || "Konsultasi Umum"}
                      </div>
                    </div>
                  </div>

                  <div>
                    <span className="text-xs text-[var(--color-muted)] font-medium">
                      Keluhan / Konteks Otomatis:
                    </span>
                    <div className="p-3 bg-[#F9FAFB] rounded-[var(--radius)] border border-[var(--color-border)] text-xs text-[var(--color-fg)] leading-relaxed mt-1 whitespace-pre-wrap">
                      {selectedLead.complaint}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs pt-1 border-t border-[var(--color-border)]">
                    <div>
                      <span className="text-[var(--color-muted)]">Masuk:</span>
                      <div className="font-mono text-[var(--color-fg)] mt-0.5" suppressHydrationWarning>
                        {new Date(selectedLead.createdAt).toLocaleString("id-ID")}
                      </div>
                    </div>
                    <div>
                      <span className="text-[var(--color-muted)]">
                        {selectedLead.completedAt ? "Selesai:" : "Pertama Dihubungi:"}
                      </span>
                      <div className="font-mono text-[var(--color-fg)] mt-0.5" suppressHydrationWarning>
                        {selectedLead.completedAt
                          ? new Date(selectedLead.completedAt).toLocaleString("id-ID")
                          : selectedLead.contactedAt
                            ? new Date(selectedLead.contactedAt).toLocaleString("id-ID")
                            : "Belum pernah"}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Update Status Dropdown */}
              <div className="space-y-2 pt-2 border-t border-[var(--color-border)]">
                <Label htmlFor="status-select">Status Penanganan</Label>
                <select
                  id="status-select"
                  value={selectedLead.status}
                  onChange={(e) => handleStatusChange(e.target.value as LeadStatus)}
                  disabled={updating}
                  className="flex h-10 w-full rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-1.5 text-xs text-[var(--color-fg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)]"
                >
                  {Object.entries(STATUS_CONFIG).map(([val, cfg]) => (
                    <option key={val} value={val}>
                      {cfg.label}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-[var(--color-muted)]">
                  Transisi pertama ke SELESAI (DONE) otomatis mengunci tanggal selesai &amp; menghitung tanggal akhir garansi.
                </p>
              </div>

              {/* Aksi Cepat: Nota Digital & 1-Klik Testimoni */}
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleCopyReceipt}
                  className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[var(--radius)] border border-[var(--color-border)] bg-[#F9FAFB] px-2.5 text-xs font-medium text-[var(--color-primary)] hover:bg-[#F1F4F6]"
                >
                  {copiedReceipt ? (
                    <>
                      <IconCheck className="h-3.5 w-3.5 text-emerald-600" />
                      <span>Nota WA Tersalin</span>
                    </>
                  ) : (
                    <>
                      <IconReceipt className="h-3.5 w-3.5 text-[var(--color-accent)]" />
                      <span>Salin Nota WA</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setReceiptDialogOpen(true)}
                  className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[var(--radius)] border border-[var(--color-border)] bg-[#F9FAFB] px-2.5 text-xs font-medium text-[var(--color-primary)] hover:bg-[#F1F4F6]"
                >
                  <IconPrinter className="h-3.5 w-3.5 text-[var(--color-muted)]" />
                  <span>Cetak / PDF Nota</span>
                </button>

                {selectedLead.status === "DONE" && (
                  <Link
                    href={`/admin/testimonials/new?name=${encodeURIComponent(
                      selectedLead.name
                    )}&device=${encodeURIComponent(selectedLead.deviceType)}`}
                    className="inline-flex h-8 items-center gap-1.5 rounded-[var(--radius)] border border-amber-200 bg-amber-50 px-2.5 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                  >
                    <IconStar className="h-3.5 w-3.5" />
                    <span>Jadikan Testimoni</span>
                  </Link>
                )}
              </div>

              {/* Jadwal, Mode Servis, Harga, Pembayaran & Garansi */}
              <div className="space-y-3 pt-2 border-t border-[var(--color-border)]">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label htmlFor="service-mode-select">Mode Servis</Label>
                    <select
                      id="service-mode-select"
                      value={serviceModeInput}
                      onChange={(e) => setServiceModeInput(e.target.value as ServiceMode)}
                      disabled={updating}
                      className="flex h-9 w-full rounded-[var(--radius)] border border-[var(--color-border)] bg-white px-2.5 text-xs"
                    >
                      <option value="REMOTE">Remote (AnyDesk/USB)</option>
                      <option value="OFFLINE">Offline (Perjanjian)</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <Label htmlFor="follow-up-at">Jadwal Follow-up</Label>
                    <Input
                      id="follow-up-at"
                      type="datetime-local"
                      value={followUpInput}
                      onChange={(e) => setFollowUpInput(e.target.value)}
                      disabled={updating}
                      className="h-9 text-xs"
                    />
                  </div>
                </div>
                {isOverdue && (
                  <p className="text-[11px] font-semibold text-[var(--color-danger)]">
                    Follow-up sudah lewat jadwal.
                  </p>
                )}

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label htmlFor="agreed-price">Harga Deal (Rp, internal)</Label>
                    <Input
                      id="agreed-price"
                      type="number"
                      inputMode="numeric"
                      min={0}
                      step={5000}
                      placeholder="150000"
                      value={agreedPriceInput}
                      onChange={(e) => setAgreedPriceInput(e.target.value)}
                      disabled={updating}
                      className="h-9 font-mono text-xs"
                    />
                  </div>

                  <div className="space-y-1">
                    <Label htmlFor="payment-status-select">Status Pembayaran</Label>
                    <select
                      id="payment-status-select"
                      value={paymentStatusInput}
                      onChange={(e) => setPaymentStatusInput(e.target.value as PaymentStatus)}
                      disabled={updating}
                      className="flex h-9 w-full rounded-[var(--radius)] border border-[var(--color-border)] bg-white px-2.5 text-xs"
                    >
                      <option value="UNPAID">Belum Bayar</option>
                      <option value="DP">DP Masuk</option>
                      <option value="PAID">Lunas</option>
                    </select>
                  </div>
                </div>

                {paymentStatusInput !== "UNPAID" && (
                  <div className="grid grid-cols-1 gap-3 rounded-[var(--radius)] border border-[var(--color-border)] bg-[#F9FAFB] p-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <Label htmlFor="paid-amount">Nominal Dibayar (Rp)</Label>
                      <Input
                        id="paid-amount"
                        type="number"
                        min={0}
                        step={5000}
                        placeholder={paymentStatusInput === "PAID" ? agreedPriceInput || "150000" : "50000"}
                        value={paidAmountInput}
                        onChange={(e) => setPaidAmountInput(e.target.value)}
                        disabled={updating}
                        className="h-9 bg-white font-mono text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="payment-method">Metode Bayar</Label>
                      <select
                        id="payment-method"
                        value={paymentMethodInput}
                        onChange={(e) => setPaymentMethodInput(e.target.value)}
                        disabled={updating}
                        className="flex h-9 w-full rounded-[var(--radius)] border border-[var(--color-border)] bg-white px-2.5 text-xs"
                      >
                        <option value="">Pilih metode...</option>
                        {PAYMENT_METHOD_OPTIONS.map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}

                {/* Preset Garansi Software */}
                <div className="space-y-1.5">
                  <Label className="flex items-center gap-1.5">
                    <IconShieldCheck className="h-4 w-4 text-[var(--color-accent)]" />
                    <span>Garansi Software</span>
                  </Label>
                  <div className="grid grid-cols-4 gap-1.5">
                    {WARRANTY_PRESET_DAYS.map((days) => {
                      const active = warrantyDaysInput === days;
                      return (
                        <button
                          key={days}
                          type="button"
                          disabled={updating}
                          onClick={() => setWarrantyDaysInput(days)}
                          className={`h-8 cursor-pointer rounded-[var(--radius)] border text-xs font-medium transition-colors ${
                            active
                              ? "border-[var(--color-primary)] bg-[var(--color-primary)] text-white"
                              : "border-[var(--color-border)] bg-white text-[var(--color-fg)] hover:bg-[#F1F4F6]"
                          }`}
                        >
                          {days === 0 ? "Tanpa" : `${days} Hari`}
                        </button>
                      );
                    })}
                  </div>
                  {selectedLead.warrantyUntil && (
                    <p className="text-[11px] text-emerald-700 font-medium">
                      Garansi aktif s/d {formatShortIdDate(selectedLead.warrantyUntil)} (tampil di /cek-servis tanpa nominal harga).
                    </p>
                  )}
                </div>

                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleSaveOps}
                  disabled={updating}
                  className="w-full gap-2"
                >
                  {updating ? (
                    <IconLoader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <IconCheck className="w-4 h-4" />
                  )}
                  Simpan Jadwal, Pembayaran &amp; Garansi
                </Button>
              </div>

              {/* Catatan Internal Admin */}
              <div className="space-y-2 pt-2 border-t border-[var(--color-border)]">
                <Label htmlFor="admin-note" className="flex items-center gap-1.5">
                  <IconNotes className="w-4 h-4 text-[var(--color-muted)]" />
                  <span>Catatan Internal Admin</span>
                </Label>
                <Textarea
                  id="admin-note"
                  rows={3}
                  placeholder="Tulis catatan teknis, kode AnyDesk, versi ROM, dll..."
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  disabled={updating}
                  className="text-xs"
                />
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleSaveNote}
                  disabled={updating}
                  className="w-full gap-2"
                >
                  {updating ? (
                    <IconLoader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <IconCheck className="w-4 h-4" />
                  )}
                  Simpan Catatan
                </Button>
              </div>

              {/* Riwayat aktivitas */}
              <div className="space-y-2 pt-2 border-t border-[var(--color-border)]">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--color-primary)]">
                  <IconHistory className="w-4 h-4 text-[var(--color-muted)]" />
                  Riwayat Aktivitas
                </div>
                {selectedLead.activities && selectedLead.activities.length > 0 ? (
                  <ul className="space-y-2 max-h-60 overflow-y-auto pr-1">
                    {selectedLead.activities.map((activity) => (
                      <li key={activity.id} className="text-xs">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-[var(--color-secondary)]">
                            {ACTIVITY_LABEL[activity.kind] || activity.kind}
                          </span>
                          <span className="font-mono text-[10px] text-[var(--color-muted)]">
                            {new Date(activity.createdAt).toLocaleString("id-ID")}
                          </span>
                        </div>
                        <p className="text-[var(--color-fg)] whitespace-pre-wrap">
                          {activity.message}
                        </p>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-[var(--color-muted)]">
                    Belum ada aktivitas tercatat.
                  </p>
                )}
              </div>

              {/* Hapus lead */}
              <div className="pt-2 border-t border-[var(--color-border)]">
                <Button
                  size="sm"
                  variant="danger"
                  onClick={handleDelete}
                  disabled={updating}
                  className="w-full gap-2"
                >
                  <IconTrash className="w-4 h-4" />
                  Hapus Lead
                </Button>
              </div>
            </>
          ) : (
            <div className="py-12 text-center text-sm text-[var(--color-muted)]">
              Pilih salah satu lead di tabel untuk melihat dan mengelola detailnya.
            </div>
          )}
        </div>
      </div>

      {/* Native <dialog> Nota Digital Cetak / PDF */}
      <dialog
        ref={receiptDialogRef}
        {...({ closedby: "any" } as Record<string, string>)}
        aria-labelledby="receipt-dialog-title"
        onClose={() => setReceiptDialogOpen(false)}
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-xl border border-slate-200 bg-white p-0 text-[#0b1220] shadow-2xl"
      >
        {selectedLead && (
          <div className="print-receipt-root">
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-3.5 print:hidden">
              <h2 id="receipt-dialog-title" className="font-heading text-sm font-bold text-[#0b1220]">
                Nota Servis Digital #{getTicketCode(selectedLead.id)}
              </h2>
              <button
                type="button"
                onClick={() => setReceiptDialogOpen(false)}
                aria-label="Tutup pratinjau nota"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200"
              >
                <IconX className="h-4 w-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div className="border-b border-dashed border-slate-300 pb-3 text-center">
                <p className="font-heading text-base font-bold tracking-tight text-[#0b1220]">
                  TECHFIXSOFTWARE
                </p>
                <p className="text-[11px] text-slate-500">
                  Spesialis Servis Software Android Remote &amp; Perjanjian
                </p>
                <p className="mt-1 font-mono text-[11px] font-semibold text-[#0f766e]">
                  TIKET #{getTicketCode(selectedLead.id)} ·{" "}
                  {formatShortIdDate(selectedLead.completedAt || selectedLead.createdAt)}
                </p>
              </div>

              <dl className="space-y-1.5">
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Pelanggan</dt>
                  <dd className="font-semibold text-right">{selectedLead.name}</dd>
                </div>
                {selectedLead.phone && (
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500">WhatsApp</dt>
                    <dd className="font-mono text-right">{selectedLead.phone}</dd>
                  </div>
                )}
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Perangkat</dt>
                  <dd className="font-semibold text-right">{selectedLead.deviceType}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Layanan</dt>
                  <dd className="text-right">{selectedLead.service?.name || "Konsultasi Umum"}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Metode</dt>
                  <dd className="text-right">
                    {SERVICE_MODE_LABELS[selectedLead.serviceMode as ServiceModeValue]}
                  </dd>
                </div>
              </dl>

              <div className="border-y border-dashed border-slate-300 py-3 space-y-1.5">
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Total Biaya Deal</span>
                  <span className="font-mono font-bold text-sm text-[#0b1220]">
                    {selectedLead.agreedPrice ? formatRupiah(selectedLead.agreedPrice) : "Sesuai kesepakatan WA"}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Status Pembayaran</span>
                  <span className="font-semibold">
                    {PAYMENT_STATUS_META[selectedLead.paymentStatus as PaymentStatusValue]?.label}
                    {selectedLead.paymentMethod ? ` (${selectedLead.paymentMethod})` : ""}
                  </span>
                </div>
                {selectedLead.paymentStatus === "DP" && selectedLead.paidAmount ? (
                  <>
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-500">DP Dibayar</span>
                      <span className="font-mono">{formatRupiah(selectedLead.paidAmount)}</span>
                    </div>
                    {selectedLead.agreedPrice && selectedLead.agreedPrice > selectedLead.paidAmount && (
                      <div className="flex justify-between gap-2 font-semibold text-rose-700">
                        <span>Sisa Pelunasan</span>
                        <span className="font-mono">
                          {formatRupiah(selectedLead.agreedPrice - selectedLead.paidAmount)}
                        </span>
                      </div>
                    )}
                  </>
                ) : null}
                {selectedLead.warrantyUntil && (
                  <div className="flex justify-between gap-2 text-emerald-700 font-semibold">
                    <span>Garansi Software</span>
                    <span>Aktif s/d {formatShortIdDate(selectedLead.warrantyUntil)}</span>
                  </div>
                )}
              </div>

              <div className="text-center text-[11px] text-slate-500 space-y-1">
                <p>Cek progres &amp; masa garansi di:</p>
                <p className="font-mono text-[#0f766e] break-all">{trackingUrl}</p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3 print:hidden">
              <Button type="button" size="sm" variant="outline" onClick={handleCopyReceipt}>
                {copiedReceipt ? "Tersalin!" : "Salin Teks WA"}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                className="gap-1.5"
                onClick={() => window.print()}
              >
                <IconPrinter className="h-4 w-4" />
                <span>Cetak / Simpan PDF</span>
              </Button>
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
}
