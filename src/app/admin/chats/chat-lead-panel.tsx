"use client";

import * as React from "react";
import Link from "next/link";
import {
  IconCheck,
  IconExternalLink,
  IconLoader2,
  IconReceipt,
  IconRepeat,
  IconSend,
  IconShieldCheck,
  IconUserPlus,
  IconX,
} from "@tabler/icons-react";
import {
  formatShortIdDate,
  formatWhatsAppReceipt,
  getTicketCode,
  PAYMENT_METHOD_OPTIONS,
  WARRANTY_PRESET_DAYS,
  type PaymentStatusValue,
  type ServiceModeValue,
} from "@/lib/service-receipt";

export interface ChatLinkedLeadDetail {
  id: string;
  name: string;
  phone: string | null;
  deviceType: string;
  complaint: string;
  status: string;
  serviceId: string | null;
  serviceName: string;
  serviceMode: ServiceModeValue;
  agreedPrice: number | null;
  paymentStatus: PaymentStatusValue;
  paidAmount: number | null;
  paymentMethod: string | null;
  warrantyDays: number | null;
  warrantyUntil: string | null;
  completedAt: string | null;
  createdAt: string;
  refCode: string | null;
  adminNote: string | null;
}

interface ChatLeadPanelProps {
  lead: ChatLinkedLeadDetail | null;
  previousLeadsCount: number;
  services: Array<{ id: string; name: string }>;
  onLinkOrder: () => void;
  onLeadSaved: () => void;
  onInsertReceiptToChat: (text: string) => void;
  onClose?: () => void;
}

export function ChatLeadPanel({
  lead,
  previousLeadsCount,
  services,
  onLinkOrder,
  onLeadSaved,
  onInsertReceiptToChat,
  onClose,
}: ChatLeadPanelProps) {
  const [status, setStatus] = React.useState(lead?.status || "NEW");
  const [deviceType, setDeviceType] = React.useState(lead?.deviceType || "");
  const [serviceId, setServiceId] = React.useState(lead?.serviceId || "");
  const [serviceMode, setServiceMode] = React.useState<ServiceModeValue>(
    lead?.serviceMode || "REMOTE"
  );
  const [agreedPrice, setAgreedPrice] = React.useState(
    lead?.agreedPrice ? String(lead.agreedPrice) : ""
  );
  const [paymentStatus, setPaymentStatus] = React.useState<PaymentStatusValue>(
    lead?.paymentStatus || "UNPAID"
  );
  const [paidAmount, setPaidAmount] = React.useState(
    lead?.paidAmount ? String(lead.paidAmount) : ""
  );
  const [paymentMethod, setPaymentMethod] = React.useState(lead?.paymentMethod || "");
  const [warrantyDays, setWarrantyDays] = React.useState<number>(lead?.warrantyDays || 0);
  const [adminNote, setAdminNote] = React.useState(lead?.adminNote || "");

  const [saving, setSaving] = React.useState(false);
  const [savedNotice, setSavedNotice] = React.useState<string | null>(null);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [copiedReceipt, setCopiedReceipt] = React.useState(false);

  React.useEffect(() => {
    if (!lead) return;
    setStatus(lead.status);
    setDeviceType(lead.deviceType);
    setServiceId(lead.serviceId || "");
    setServiceMode(lead.serviceMode || "REMOTE");
    setAgreedPrice(lead.agreedPrice ? String(lead.agreedPrice) : "");
    setPaymentStatus(lead.paymentStatus || "UNPAID");
    setPaidAmount(lead.paidAmount ? String(lead.paidAmount) : "");
    setPaymentMethod(lead.paymentMethod || "");
    setWarrantyDays(lead.warrantyDays || 0);
    setAdminNote(lead.adminNote || "");
    setSavedNotice(null);
    setErrorMsg(null);
  }, [lead]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lead) return;
    setSaving(true);
    setSavedNotice(null);
    setErrorMsg(null);

    try {
      const priceNum = agreedPrice.trim() ? Number.parseInt(agreedPrice, 10) : null;
      const paidNum = paidAmount.trim() ? Number.parseInt(paidAmount, 10) : null;

      const res = await fetch(`/api/v1/admin/leads/${lead.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          deviceType: deviceType.trim() || lead.deviceType,
          serviceId: serviceId || null,
          serviceMode,
          agreedPrice: Number.isFinite(priceNum) ? priceNum : null,
          paymentStatus,
          paidAmount:
            paymentStatus === "UNPAID"
              ? null
              : Number.isFinite(paidNum)
                ? paidNum
                : null,
          paymentMethod: paymentStatus === "UNPAID" ? null : paymentMethod || null,
          warrantyDays: warrantyDays > 0 ? warrantyDays : null,
          adminNote: adminNote.trim() || null,
        }),
      });

      const payload = (await res.json().catch(() => null)) as {
        success?: boolean;
        error?: { message?: string };
      } | null;

      if (!res.ok || !payload?.success) {
        setErrorMsg(payload?.error?.message || "Gagal menyimpan perubahan order.");
      } else {
        setSavedNotice("Order tersimpan.");
        onLeadSaved();
        window.setTimeout(() => setSavedNotice(null), 2500);
      }
    } catch {
      setErrorMsg("Koneksi gagal saat menyimpan.");
    } finally {
      setSaving(false);
    }
  };

  const buildReceipt = () => {
    if (!lead) return "";
    const selectedSvc = services.find((s) => s.id === serviceId);
    const origin =
      typeof window !== "undefined" ? window.location.origin : "https://techfixsoftware.web.id";
    return formatWhatsAppReceipt(
      {
        id: lead.id,
        name: lead.name,
        phone: lead.phone,
        deviceType: deviceType.trim() || lead.deviceType,
        complaint: lead.complaint,
        serviceName: selectedSvc?.name || lead.serviceName,
        status,
        serviceMode,
        agreedPrice: agreedPrice.trim() ? Number.parseInt(agreedPrice, 10) : null,
        paymentStatus,
        paidAmount: paidAmount.trim() ? Number.parseInt(paidAmount, 10) : null,
        paymentMethod: paymentMethod || null,
        warrantyDays: warrantyDays > 0 ? warrantyDays : null,
        warrantyUntil: lead.warrantyUntil,
        completedAt: lead.completedAt,
        createdAt: lead.createdAt,
      },
      origin
    );
  };

  const handleCopyReceipt = async () => {
    const text = buildReceipt();
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedReceipt(true);
      window.setTimeout(() => setCopiedReceipt(false), 2000);
    } catch {
      // ignore
    }
  };

  const fieldCls =
    "h-8 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-[#0b1220] focus:border-[#0f766e] focus:outline-none focus:ring-2 focus:ring-[#0f766e]/20 disabled:opacity-50";

  return (
    <aside
      aria-label="Info Order Pelanggan"
      className="flex min-h-0 flex-col border-l border-slate-200/80 bg-[#f8faf9]"
    >
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-200/80 bg-white px-4 py-3">
        <div className="min-w-0">
          <h3 className="text-xs font-semibold uppercase tracking-[0.06em] text-slate-600">
            Info Order
          </h3>
          {lead && (
            <p className="font-mono text-[11px] font-semibold text-[#0b1220]">
              Tiket #{getTicketCode(lead.id)}
            </p>
          )}
        </div>
        <div className="flex items-center gap-1">
          {lead && (
            <Link
              href={`/admin/leads?lead=${lead.id}`}
              title="Buka halaman Leads lengkap"
              className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-[#0b1220]"
            >
              <IconExternalLink className="h-3.5 w-3.5" />
            </Link>
          )}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup panel info order"
              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-[#0b1220]"
            >
              <IconX className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-4">
        {!lead ? (
          <div className="rounded-lg border border-dashed border-slate-300 bg-white p-4 text-center space-y-2.5">
            <p className="text-xs font-semibold text-[#0b1220]">
              Sesi ini belum tertaut ke Order
            </p>
            <p className="text-[11px] leading-relaxed text-slate-600">
              Tautkan sesi chat ini agar Anda bisa langsung mengatur status, harga deal, DP/Lunas,
              dan garansi dari layar ini.
            </p>
            <button
              type="button"
              onClick={onLinkOrder}
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg bg-[#0b1220] px-3 text-xs font-semibold text-white hover:bg-[#0f766e]"
            >
              <IconUserPlus className="h-3.5 w-3.5" />
              <span>Tautkan ke Lead</span>
            </button>
          </div>
        ) : (
          <form onSubmit={handleSave} className="space-y-3.5 text-xs">
            {previousLeadsCount > 0 && (
              <div className="flex items-center gap-2 rounded-lg border border-teal-200 bg-teal-50 px-3 py-2 text-[11px] font-semibold text-teal-900">
                <IconRepeat className="h-3.5 w-3.5 shrink-0 text-teal-700" />
                <span>Pelanggan repeat ({previousLeadsCount} riwayat sebelumnya)</span>
              </div>
            )}

            {errorMsg && (
              <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-2 text-[11px] text-rose-800">
                {errorMsg}
              </p>
            )}
            {savedNotice && (
              <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-2 text-[11px] font-medium text-emerald-800">
                {savedNotice}
              </p>
            )}

            <div className="space-y-1">
              <label htmlFor="clp-status" className="block text-[11px] font-semibold text-slate-600">
                Status Order
              </label>
              <select
                id="clp-status"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                disabled={saving}
                className={fieldCls}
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

            <div className="space-y-1">
              <label htmlFor="clp-device" className="block text-[11px] font-semibold text-slate-600">
                Tipe HP / Perangkat
              </label>
              <input
                id="clp-device"
                value={deviceType}
                onChange={(e) => setDeviceType(e.target.value)}
                disabled={saving}
                placeholder="POCO X3 Pro / Samsung A54"
                className={fieldCls}
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="clp-service" className="block text-[11px] font-semibold text-slate-600">
                Layanan
              </label>
              <select
                id="clp-service"
                value={serviceId}
                onChange={(e) => setServiceId(e.target.value)}
                disabled={saving}
                className={fieldCls}
              >
                <option value="">Konsultasi Umum</option>
                {services.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label htmlFor="clp-mode" className="block text-[11px] font-semibold text-slate-600">
                  Mode
                </label>
                <select
                  id="clp-mode"
                  value={serviceMode}
                  onChange={(e) => setServiceMode(e.target.value as ServiceModeValue)}
                  disabled={saving}
                  className={fieldCls}
                >
                  <option value="REMOTE">Remote</option>
                  <option value="OFFLINE">Offline</option>
                </select>
              </div>
              <div className="space-y-1">
                <label htmlFor="clp-price" className="block text-[11px] font-semibold text-slate-600">
                  Harga Deal (Rp)
                </label>
                <input
                  id="clp-price"
                  type="number"
                  min={0}
                  step={5000}
                  value={agreedPrice}
                  onChange={(e) => setAgreedPrice(e.target.value)}
                  disabled={saving}
                  placeholder="100000"
                  className={`${fieldCls} font-mono`}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label htmlFor="clp-pay" className="block text-[11px] font-semibold text-slate-600">
                  Pembayaran
                </label>
                <select
                  id="clp-pay"
                  value={paymentStatus}
                  onChange={(e) => setPaymentStatus(e.target.value as PaymentStatusValue)}
                  disabled={saving}
                  className={fieldCls}
                >
                  <option value="UNPAID">Belum Bayar</option>
                  <option value="DP">DP Masuk</option>
                  <option value="PAID">Lunas</option>
                </select>
              </div>
              {paymentStatus !== "UNPAID" && (
                <div className="space-y-1">
                  <label htmlFor="clp-paid" className="block text-[11px] font-semibold text-slate-600">
                    Dibayar (Rp)
                  </label>
                  <input
                    id="clp-paid"
                    type="number"
                    min={0}
                    step={5000}
                    value={paidAmount}
                    onChange={(e) => setPaidAmount(e.target.value)}
                    disabled={saving}
                    placeholder={agreedPrice || "50000"}
                    className={`${fieldCls} font-mono`}
                  />
                </div>
              )}
            </div>

            {paymentStatus !== "UNPAID" && (
              <div className="space-y-1">
                <label htmlFor="clp-method" className="block text-[11px] font-semibold text-slate-600">
                  Metode Bayar
                </label>
                <select
                  id="clp-method"
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  disabled={saving}
                  className={fieldCls}
                >
                  <option value="">Pilih metode...</option>
                  {PAYMENT_METHOD_OPTIONS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="space-y-1.5">
              <span className="flex items-center gap-1 text-[11px] font-semibold text-slate-600">
                <IconShieldCheck className="h-3.5 w-3.5 text-[#0f766e]" />
                Garansi Software
              </span>
              <div className="grid grid-cols-4 gap-1">
                {WARRANTY_PRESET_DAYS.map((days) => (
                  <button
                    key={days}
                    type="button"
                    disabled={saving}
                    onClick={() => setWarrantyDays(days)}
                    className={`h-7 cursor-pointer rounded-md border text-[11px] font-medium transition-colors ${
                      warrantyDays === days
                        ? "border-[#0b1220] bg-[#0b1220] text-white"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {days === 0 ? "Tanpa" : `${days}H`}
                  </button>
                ))}
              </div>
              {lead.warrantyUntil && (
                <p className="text-[11px] font-medium text-emerald-700">
                  Aktif s/d {formatShortIdDate(lead.warrantyUntil)}
                </p>
              )}
            </div>

            <div className="space-y-1">
              <label htmlFor="clp-note" className="block text-[11px] font-semibold text-slate-600">
                Catatan Internal
              </label>
              <textarea
                id="clp-note"
                rows={2}
                value={adminNote}
                onChange={(e) => setAdminNote(e.target.value)}
                disabled={saving}
                placeholder="Kode AnyDesk, status UBL, dll..."
                className="w-full rounded-lg border border-slate-200 bg-white p-2 text-xs text-[#0b1220] focus:border-[#0f766e] focus:outline-none focus:ring-2 focus:ring-[#0f766e]/20"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex h-9 w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[#0b1220] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#0f766e] disabled:opacity-50"
            >
              {saving ? (
                <IconLoader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <IconCheck className="h-3.5 w-3.5" />
              )}
              <span>{saving ? "Menyimpan..." : "Simpan Order"}</span>
            </button>

            <div className="grid grid-cols-2 gap-1.5 border-t border-slate-200 pt-3">
              <button
                type="button"
                onClick={handleCopyReceipt}
                className="inline-flex h-8 cursor-pointer items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
              >
                <IconReceipt className="h-3.5 w-3.5 text-[#0f766e]" />
                <span>{copiedReceipt ? "Tersalin" : "Salin Nota"}</span>
              </button>
              <button
                type="button"
                onClick={() => onInsertReceiptToChat(buildReceipt())}
                className="inline-flex h-8 cursor-pointer items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
              >
                <IconSend className="h-3.5 w-3.5 text-slate-500" />
                <span>Isi ke Chat</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </aside>
  );
}
