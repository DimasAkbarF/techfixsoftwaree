import { formatRupiah, isValidWhatsappNumber, normalizePhone } from "@/lib/phone";

export type LeadStatusKey =
  | "INQUIRY"
  | "NEW"
  | "CONTACTED"
  | "ANALYSING"
  | "NEGOTIATING"
  | "SCHEDULED"
  | "DONE"
  | "CANCELLED";

export interface LeadStatusMeta {
  key: LeadStatusKey;
  label: string;
  shortLabel: string;
  badgeClass: string;
  dotClass: string;
  selectClass: string;
  description: string;
}

export const LEAD_STATUS_META: Record<LeadStatusKey, LeadStatusMeta> = {
  INQUIRY: {
    key: "INQUIRY",
    label: "Klik WA / Tanya",
    shortLabel: "Klik WA",
    badgeClass: "border-cyan-200 bg-cyan-50 text-cyan-800",
    dotClass: "bg-cyan-500",
    selectClass: "border-cyan-200 bg-cyan-50 text-cyan-900",
    description: "Pengunjung baru klik tombol WA atau bertanya singkat",
  },
  NEW: {
    key: "NEW",
    label: "Baru Masuk",
    shortLabel: "Baru",
    badgeClass: "border-sky-200 bg-sky-50 text-sky-800",
    dotClass: "bg-sky-500",
    selectClass: "border-sky-200 bg-sky-50 text-sky-900",
    description: "Lead baru menunggu respon awal admin",
  },
  CONTACTED: {
    key: "CONTACTED",
    label: "Sudah Dihubungi",
    shortLabel: "Dihubungi",
    badgeClass: "border-indigo-200 bg-indigo-50 text-indigo-800",
    dotClass: "bg-indigo-500",
    selectClass: "border-indigo-200 bg-indigo-50 text-indigo-900",
    description: "Sudah dibalas / sedang komunikasi awal",
  },
  ANALYSING: {
    key: "ANALYSING",
    label: "Proses Analisa",
    shortLabel: "Analisa",
    badgeClass: "border-violet-200 bg-violet-50 text-violet-800",
    dotClass: "bg-violet-500",
    selectClass: "border-violet-200 bg-violet-50 text-violet-900",
    description: "Sedang cek tipe HP, kerusakan, atau kelayakan remote",
  },
  NEGOTIATING: {
    key: "NEGOTIATING",
    label: "Negosiasi Harga",
    shortLabel: "Negosiasi",
    badgeClass: "border-amber-200 bg-amber-50 text-amber-800",
    dotClass: "bg-amber-500",
    selectClass: "border-amber-200 bg-amber-50 text-amber-900",
    description: "Sudah diberi estimasi biaya, menunggu kesepakatan deal",
  },
  SCHEDULED: {
    key: "SCHEDULED",
    label: "Dijadwalkan",
    shortLabel: "Jadwal",
    badgeClass: "border-teal-200 bg-teal-50 text-teal-800",
    dotClass: "bg-teal-600",
    selectClass: "border-teal-200 bg-teal-50 text-teal-900",
    description: "Sudah deal & masuk antrean pengerjaan",
  },
  DONE: {
    key: "DONE",
    label: "Selesai",
    shortLabel: "Selesai",
    badgeClass: "border-emerald-200 bg-emerald-50 text-emerald-800",
    dotClass: "bg-emerald-600",
    selectClass: "border-emerald-200 bg-emerald-50 text-emerald-900",
    description: "Servis selesai dan tercatat di omzet",
  },
  CANCELLED: {
    key: "CANCELLED",
    label: "Batal",
    shortLabel: "Batal",
    badgeClass: "border-slate-200 bg-slate-100 text-slate-600",
    dotClass: "bg-slate-400",
    selectClass: "border-slate-200 bg-slate-100 text-slate-700",
    description: "Dibatalkan atau tidak jadi servis",
  },
};

export const LEAD_STATUS_ORDER: LeadStatusKey[] = [
  "INQUIRY",
  "NEW",
  "CONTACTED",
  "ANALYSING",
  "NEGOTIATING",
  "SCHEDULED",
  "DONE",
  "CANCELLED",
];

export const PIPELINE_STRIP_STATUSES: LeadStatusKey[] = [
  "INQUIRY",
  "NEW",
  "CONTACTED",
  "ANALYSING",
  "NEGOTIATING",
  "SCHEDULED",
  "DONE",
];

export const ACTIVE_FOLLOWUP_STATUSES: LeadStatusKey[] = [
  "NEW",
  "CONTACTED",
  "ANALYSING",
  "NEGOTIATING",
];

export const COLD_WATCH_STATUSES: LeadStatusKey[] = ["ANALYSING", "NEGOTIATING"];

export const QUICK_PRICE_PRESETS = [50_000, 75_000, 100_000, 150_000, 200_000] as const;

export function getLeadStatusMeta(status: string): LeadStatusMeta {
  return LEAD_STATUS_META[status as LeadStatusKey] ?? LEAD_STATUS_META.CANCELLED;
}

export function isColdLead(status: string, updatedAt: Date | string, nowMs = Date.now()): boolean {
  if (status !== "ANALYSING" && status !== "NEGOTIATING") return false;
  const updatedMs = new Date(updatedAt).getTime();
  if (Number.isNaN(updatedMs)) return false;
  return nowMs - updatedMs >= 24 * 60 * 60 * 1000;
}

export function getRemainingBalance(
  agreedPrice?: number | null,
  paidAmount?: number | null,
  paymentStatus?: string | null
): number {
  if (!agreedPrice || agreedPrice <= 0) return 0;
  if (paymentStatus === "PAID") return 0;
  return Math.max(0, agreedPrice - (paidAmount ?? 0));
}

export function isUnpaidOrder(
  status: string,
  paymentStatus: string,
  agreedPrice?: number | null
): boolean {
  if (status !== "SCHEDULED" && status !== "DONE") return false;
  if (!agreedPrice || agreedPrice <= 0) return false;
  return paymentStatus === "UNPAID" || paymentStatus === "DP";
}

/**
 * Membuat link WhatsApp (wa.me) dengan prateks follow-up otomatis menyesuaikan status lead.
 */
export function buildStatusAwareWaUrl(lead: {
  name: string;
  phone?: string | null;
  deviceType?: string | null;
  status: string;
  agreedPrice?: number | null;
  paidAmount?: number | null;
  paymentStatus?: string | null;
  serviceMode?: string | null;
}): string | null {
  if (!lead.phone || !isValidWhatsappNumber(lead.phone)) return null;
  const cleanPhone = normalizePhone(lead.phone);
  const customerName = lead.name?.trim() || "Kak";
  const device = lead.deviceType?.trim() || "HP Android-nya";
  const priceText = lead.agreedPrice ? formatRupiah(lead.agreedPrice) : null;
  const remaining = getRemainingBalance(lead.agreedPrice, lead.paidAmount, lead.paymentStatus);

  let text: string;
  switch (lead.status) {
    case "ANALYSING":
      text = `Halo Kak ${customerName}, untuk ${device} sedang kami cek & analisa ya. Nanti segera kami kabari hasil pengecekan dan estimasi pengerjaannya.`;
      break;
    case "NEGOTIATING":
      text = priceText
        ? `Halo Kak ${customerName}, untuk pengerjaan ${device} estimasi biayanya ${priceText}. Apakah mau langsung kita jadwalkan pengerjaannya hari ini?`
        : `Halo Kak ${customerName}, gimana untuk kelanjutan pengerjaan ${device}? Kalau cocok kita bisa langsung jadwalkan hari ini ya.`;
      break;
    case "SCHEDULED":
      text =
        lead.serviceMode === "OFFLINE"
          ? `Halo Kak ${customerName}, mengingatkan jadwal pengerjaan ${device} ya. Kabari kalau sudah siap.`
          : `Halo Kak ${customerName}, mengingatkan jadwal pengerjaan remote untuk ${device} via AnyDesk ya. Kabari kalau laptop/PC dan kabel USB sudah siap.`;
      break;
    case "DONE":
      if (remaining > 0) {
        text = `Halo Kak ${customerName}, pengerjaan ${device} sudah selesai ya. Untuk sisa pembayaran sebesar ${formatRupiah(remaining)} bisa dikonfirmasi kapan pun sudah ditransfer. Terima kasih!`;
      } else {
        text = `Halo Kak ${customerName}, terima kasih sudah servis ${device} di TechFixSoftware! Semoga awet dan lancar, kabari kapan saja jika ada kendala.`;
      }
      break;
    case "CONTACTED":
      text = `Halo Kak ${customerName}, izin follow up konsultasi ${device} sebelumnya. Apakah masih ada yang ingin ditanyakan atau mau lanjut dicek?`;
      break;
    default:
      text = `Halo Kak ${customerName}, saya dari TechFixSoftware menanggapi konsultasi untuk ${device}. Bisa dibantu info kendala detailnya?`;
      break;
  }

  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`;
}
