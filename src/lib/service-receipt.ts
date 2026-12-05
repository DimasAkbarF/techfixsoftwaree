import { formatRupiah } from "@/lib/phone";
import { SITE_URL } from "@/lib/site";

export type ServiceModeValue = "REMOTE" | "OFFLINE";
export type PaymentStatusValue = "UNPAID" | "DP" | "PAID";
export type LeadSourceValue =
  | "WEB_FORM"
  | "LIVE_CHAT"
  | "DIAGNOSA_WA"
  | "BOT_WA"
  | "WA_CLICK"
  | "WA_INBOUND"
  | "WA_MANUAL";

export const LEAD_SOURCE_META: Record<
  LeadSourceValue,
  { label: string; shortLabel: string; badgeClass: string }
> = {
  WEB_FORM: {
    label: "Form Website",
    shortLabel: "Form Web",
    badgeClass: "border-indigo-200 bg-indigo-50 text-indigo-800",
  },
  LIVE_CHAT: {
    label: "Live Chat CS (Auto)",
    shortLabel: "Live Chat",
    badgeClass: "border-teal-200 bg-teal-50 text-teal-800",
  },
  DIAGNOSA_WA: {
    label: "Diagnosa → WA (Auto)",
    shortLabel: "Diagnosa WA",
    badgeClass: "border-emerald-200 bg-emerald-50 text-emerald-800",
  },
  BOT_WA: {
    label: "Bot FAQ → WA (Auto)",
    shortLabel: "Bot WA",
    badgeClass: "border-cyan-200 bg-cyan-50 text-cyan-800",
  },
  WA_CLICK: {
    label: "Klik Tombol WA (Auto)",
    shortLabel: "Klik WA",
    badgeClass: "border-lime-200 bg-lime-50 text-lime-800",
  },
  WA_INBOUND: {
    label: "Chat WA Masuk (Auto)",
    shortLabel: "WA Masuk",
    badgeClass: "border-green-300 bg-green-50 text-green-800",
  },
  WA_MANUAL: {
    label: "Input Manual",
    shortLabel: "Manual",
    badgeClass: "border-slate-200 bg-slate-100 text-slate-700",
  },
};

export const SERVICE_MODE_LABELS: Record<ServiceModeValue, string> = {
  REMOTE: "Remote (AnyDesk / UltraViewer)",
  OFFLINE: "Offline (Perjanjian)",
};

export const PAYMENT_STATUS_META: Record<
  PaymentStatusValue,
  { label: string; badgeClass: string }
> = {
  UNPAID: {
    label: "Belum Bayar",
    badgeClass: "border-slate-200 bg-slate-100 text-slate-700",
  },
  DP: {
    label: "DP Masuk",
    badgeClass: "border-amber-200 bg-amber-50 text-amber-800",
  },
  PAID: {
    label: "Lunas",
    badgeClass: "border-emerald-200 bg-emerald-50 text-emerald-800",
  },
};

export const PAYMENT_METHOD_OPTIONS = [
  "QRIS",
  "Transfer Bank",
  "E-Wallet (DANA/OVO/GoPay)",
  "Tunai (Offline)",
] as const;

export const WARRANTY_PRESET_DAYS = [0, 7, 14, 30] as const;

export function getTicketCode(leadId: string): string {
  return leadId.slice(-6).toUpperCase();
}

export function computeWarrantyUntil(baseDate: Date, warrantyDays: number | null | undefined): Date | null {
  if (!warrantyDays || warrantyDays <= 0) return null;
  return new Date(baseDate.getTime() + warrantyDays * 24 * 60 * 60 * 1000);
}

export function formatShortIdDate(value: Date | string | null | undefined): string {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export interface ServiceReceiptLead {
  id: string;
  name: string;
  phone: string | null;
  deviceType: string;
  complaint: string;
  serviceName: string;
  status: string;
  serviceMode: ServiceModeValue;
  agreedPrice: number | null;
  paymentStatus: PaymentStatusValue;
  paidAmount: number | null;
  paymentMethod: string | null;
  warrantyDays: number | null;
  warrantyUntil: Date | string | null;
  completedAt: Date | string | null;
  createdAt: Date | string;
}

export function formatWhatsAppReceipt(
  lead: ServiceReceiptLead,
  origin?: string
): string {
  const ticket = getTicketCode(lead.id);
  const baseUrl = (origin || SITE_URL).replace(/\/+$/, "");
  const trackingUrl = `${baseUrl}/cek-servis?ticket=${ticket}`;
  const modeLabel = SERVICE_MODE_LABELS[lead.serviceMode] || SERVICE_MODE_LABELS.REMOTE;
  const paymentMeta = PAYMENT_STATUS_META[lead.paymentStatus] || PAYMENT_STATUS_META.UNPAID;

  const lines: string[] = [
    `*NOTA SERVIS DIGITAL — TECHFIXSOFTWARE*`,
    `Tiket: *#${ticket}*`,
    `Tanggal: ${formatShortIdDate(lead.completedAt || lead.createdAt)}`,
    `--------------------------------`,
    `Pelanggan: ${lead.name}`,
    `Perangkat: ${lead.deviceType}`,
    `Layanan: ${lead.serviceName}`,
    `Metode: ${modeLabel}`,
  ];

  if (lead.agreedPrice && lead.agreedPrice > 0) {
    lines.push(`Total Biaya: *${formatRupiah(lead.agreedPrice)}*`);
  }

  let payLine = `Status Bayar: *${paymentMeta.label}*`;
  if (lead.paymentMethod) {
    payLine += ` (${lead.paymentMethod})`;
  }
  lines.push(payLine);

  if (lead.paymentStatus === "DP" && lead.paidAmount && lead.paidAmount > 0) {
    lines.push(`DP Dibayar: ${formatRupiah(lead.paidAmount)}`);
    if (lead.agreedPrice && lead.agreedPrice > lead.paidAmount) {
      lines.push(`Sisa Pelunasan: *${formatRupiah(lead.agreedPrice - lead.paidAmount)}*`);
    }
  }

  if (lead.warrantyUntil) {
    lines.push(
      `Garansi Software: *Aktif s/d ${formatShortIdDate(lead.warrantyUntil)}*${
        lead.warrantyDays ? ` (${lead.warrantyDays} hari)` : ""
      }`
    );
  } else if (lead.warrantyDays && lead.warrantyDays > 0) {
    lines.push(`Garansi Software: ${lead.warrantyDays} hari sejak selesai`);
  }

  lines.push(
    `--------------------------------`,
    `Cek status & garansi kapan saja:`,
    trackingUrl,
    `_(Gunakan kode tiket ${ticket} & 4 digit terakhir nomor WA Anda)_`,
    ``,
    `Terima kasih telah mempercayakan perangkat Anda kepada TechFixSoftware.`
  );

  return lines.join("\n");
}
