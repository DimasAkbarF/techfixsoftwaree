"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { IconX, IconLoader2, IconAlertCircle } from "@tabler/icons-react";
import { PAYMENT_METHOD_OPTIONS } from "@/lib/service-receipt";
import { QUICK_PRICE_PRESETS } from "@/lib/lead-status";

export interface ManualOrderServiceOption {
  id: string;
  name: string;
  priceFromLabel: string;
}

export interface ManualOrderPrefill {
  name?: string;
  phone?: string;
  deviceType?: string;
  complaint?: string;
  chatSessionId?: string;
  source?: "WA_MANUAL" | "LIVE_CHAT";
}

interface ManualOrderDialogProps {
  open: boolean;
  onClose: () => void;
  services: ManualOrderServiceOption[];
  prefill?: ManualOrderPrefill | null;
  onCreated?: (lead: { id: string; status: string }) => void;
}

export function ManualOrderDialog({
  open,
  onClose,
  services,
  prefill,
  onCreated,
}: ManualOrderDialogProps) {
  const router = useRouter();
  const dialogRef = React.useRef<HTMLDialogElement>(null);

  const [name, setName] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [deviceType, setDeviceType] = React.useState("");
  const [serviceId, setServiceId] = React.useState("");
  const [serviceMode, setServiceMode] = React.useState<"REMOTE" | "OFFLINE">("REMOTE");
  const [status, setStatus] = React.useState<
    "NEW" | "CONTACTED" | "ANALYSING" | "NEGOTIATING" | "SCHEDULED" | "DONE"
  >("NEGOTIATING");
  const [agreedPrice, setAgreedPrice] = React.useState("");
  const [paymentStatus, setPaymentStatus] = React.useState<"UNPAID" | "DP" | "PAID">("UNPAID");
  const [paidAmount, setPaidAmount] = React.useState("");
  const [paymentMethod, setPaymentMethod] = React.useState("");
  const [complaint, setComplaint] = React.useState("");
  const [adminNote, setAdminNote] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!open) return;
    if (prefill) {
      setName(prefill.name || "");
      setPhone(prefill.phone || "");
      setDeviceType(prefill.deviceType || "");
      setComplaint(prefill.complaint || "");
      setStatus(prefill.chatSessionId ? "NEW" : "SCHEDULED");
    }
    setError(null);
  }, [open, prefill]);

  React.useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  React.useEffect(() => {
    const dialog = dialogRef.current;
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
      if (pressedOutside && isOutside(e)) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener("pointerdown", onDown);
    dialog.addEventListener("pointerup", onUp);
    return () => {
      dialog.removeEventListener("pointerdown", onDown);
      dialog.removeEventListener("pointerup", onUp);
    };
  }, []);

  const resetForm = () => {
    setName("");
    setPhone("");
    setDeviceType("");
    setServiceId("");
    setServiceMode("REMOTE");
    setStatus("NEGOTIATING");
    setAgreedPrice("");
    setPaymentStatus("UNPAID");
    setPaidAmount("");
    setPaymentMethod("");
    setComplaint("");
    setAdminNote("");
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const priceNum = agreedPrice.trim() ? parseInt(agreedPrice.replace(/\D/g, ""), 10) : null;
      const paidNum = paidAmount.trim() ? parseInt(paidAmount.replace(/\D/g, ""), 10) : null;
      const res = await fetch("/api/v1/admin/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          phone: phone.trim() || null,
          deviceType,
          complaint,
          serviceId: serviceId || null,
          serviceMode,
          status,
          source: prefill?.source || "WA_MANUAL",
          chatSessionId: prefill?.chatSessionId || null,
          agreedPrice: Number.isFinite(priceNum) ? priceNum : null,
          paymentStatus,
          paidAmount: paymentStatus === "UNPAID" ? null : Number.isFinite(paidNum) ? paidNum : null,
          paymentMethod: paymentStatus === "UNPAID" ? null : paymentMethod || null,
          adminNote: adminNote.trim() || null,
        }),
      });

      const payload = (await res.json().catch(() => null)) as {
        success?: boolean;
        data?: { id: string; status: string };
        error?: { message?: string };
      } | null;

      if (!res.ok || !payload?.success) {
        setError(payload?.error?.message || "Gagal menyimpan data order.");
        setSubmitting(false);
        return;
      }

      const created = payload.data;
      resetForm();
      setSubmitting(false);
      onClose();
      if (created) {
        onCreated?.(created);
      }
      router.refresh();
    } catch {
      setError("Koneksi gagal. Periksa jaringan lalu coba lagi.");
      setSubmitting(false);
    }
  };

  const inputCls =
    "mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-3 text-xs text-[#0b1220] placeholder:text-slate-400 focus:border-[#0d9488] focus:outline-none focus:ring-2 focus:ring-[#0d9488]/20 disabled:opacity-50";

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: "any" } as Record<string, string>)}
      aria-labelledby="manual-order-title"
      onClose={() => {
        if (dialogRef.current) dialogRef.current.returnValue = "";
        onClose();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-xl border border-slate-200 bg-white p-0 text-[#0b1220] shadow-2xl"
    >
      <div className="flex items-start justify-between gap-4 border-b border-slate-200 bg-slate-50/80 px-5 py-4">
        <div>
          <h1 id="manual-order-title" className="font-heading text-sm font-bold text-[#0b1220]">
            {prefill?.chatSessionId ? "Tautkan Sesi Chat ke Lead" : "Input Order Manual (Fallback)"}
          </h1>
          <p className="mt-0.5 text-xs text-slate-500">
            {prefill?.chatSessionId
              ? "Simpan percakapan ini sebagai record Lead di pipeline operasional."
              : "Lead dari Web, Live Chat, & klik WA sudah tercatat otomatis. Gunakan form ini hanya untuk order telepon/offline tanpa chat."}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup dialog"
          className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-200/70 hover:text-[#0b1220] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e]"
        >
          <IconX className="h-4 w-4" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3.5 bg-white p-5">
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-800"
          >
            <IconAlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="mo-name" className="block text-xs font-semibold text-slate-700">
              Nama Pelanggan *
            </label>
            <input
              id="mo-name"
              required
              autoFocus
              disabled={submitting}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Budi Santoso"
              className={inputCls}
            />
          </div>

          <div>
            <label htmlFor="mo-phone" className="block text-xs font-semibold text-slate-700">
              No. WhatsApp
            </label>
            <input
              id="mo-phone"
              disabled={submitting}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="0812xxxxxxxx"
              className={`${inputCls} font-mono`}
            />
          </div>

          <div>
            <label htmlFor="mo-device" className="block text-xs font-semibold text-slate-700">
              Merek &amp; Tipe HP *
            </label>
            <input
              id="mo-device"
              required
              disabled={submitting}
              value={deviceType}
              onChange={(e) => setDeviceType(e.target.value)}
              placeholder="POCO X3 Pro / Samsung A54"
              className={inputCls}
            />
          </div>

          <div>
            <label htmlFor="mo-service" className="block text-xs font-semibold text-slate-700">
              Layanan
            </label>
            <select
              id="mo-service"
              disabled={submitting}
              value={serviceId}
              onChange={(e) => setServiceId(e.target.value)}
              className={inputCls}
            >
              <option value="">Konsultasi Umum</option>
              {services.map((svc) => (
                <option key={svc.id} value={svc.id}>
                  {svc.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="mo-mode" className="block text-xs font-semibold text-slate-700">
              Mode Pengerjaan
            </label>
            <select
              id="mo-mode"
              disabled={submitting}
              value={serviceMode}
              onChange={(e) => setServiceMode(e.target.value as "REMOTE" | "OFFLINE")}
              className={inputCls}
            >
              <option value="REMOTE">Remote (AnyDesk / UltraViewer)</option>
              <option value="OFFLINE">Offline (Perjanjian)</option>
            </select>
          </div>

          <div>
            <label htmlFor="mo-status" className="block text-xs font-semibold text-slate-700">
              Status Awal
            </label>
            <select
              id="mo-status"
              disabled={submitting}
              value={status}
              onChange={(e) =>
                setStatus(
                  e.target.value as
                    | "NEW"
                    | "CONTACTED"
                    | "ANALYSING"
                    | "NEGOTIATING"
                    | "SCHEDULED"
                    | "DONE"
                )
              }
              className={inputCls}
            >
              <option value="NEW">Baru Masuk</option>
              <option value="CONTACTED">Sudah Dihubungi</option>
              <option value="ANALYSING">Proses Analisa (Cek HP)</option>
              <option value="NEGOTIATING">Negosiasi Harga</option>
              <option value="SCHEDULED">Dijadwalkan (Deal — Pipeline)</option>
              <option value="DONE">Selesai (Masuk Omzet)</option>
            </select>
          </div>

          <div>
            <label htmlFor="mo-price" className="block text-xs font-semibold text-slate-700">
              Estimasi / Harga Deal (Rp)
            </label>
            <input
              id="mo-price"
              type="number"
              min={0}
              step={5000}
              disabled={submitting}
              value={agreedPrice}
              onChange={(e) => setAgreedPrice(e.target.value)}
              placeholder="75000"
              className={`${inputCls} font-mono`}
            />
            <div className="mt-1.5 flex flex-wrap gap-1">
              {QUICK_PRICE_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setAgreedPrice(String(preset))}
                  className="cursor-pointer rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-700 hover:border-[#0f766e] hover:bg-teal-50 hover:text-[#0f766e]"
                >
                  {preset / 1000}rb
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="mo-pay-status" className="block text-xs font-semibold text-slate-700">
              Status Pembayaran
            </label>
            <select
              id="mo-pay-status"
              disabled={submitting}
              value={paymentStatus}
              onChange={(e) => setPaymentStatus(e.target.value as "UNPAID" | "DP" | "PAID")}
              className={inputCls}
            >
              <option value="UNPAID">Belum Bayar</option>
              <option value="DP">DP Masuk</option>
              <option value="PAID">Lunas</option>
            </select>
          </div>
        </div>

        {paymentStatus !== "UNPAID" && (
          <div className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-slate-50/70 p-3 sm:grid-cols-2">
            <div>
              <label htmlFor="mo-paid" className="block text-xs font-semibold text-slate-700">
                Nominal Dibayar (Rp)
              </label>
              <input
                id="mo-paid"
                type="number"
                min={0}
                step={5000}
                disabled={submitting}
                value={paidAmount}
                onChange={(e) => setPaidAmount(e.target.value)}
                placeholder={paymentStatus === "PAID" ? agreedPrice || "75000" : "25000"}
                className={`${inputCls} font-mono`}
              />
            </div>
            <div>
              <label htmlFor="mo-method" className="block text-xs font-semibold text-slate-700">
                Metode Bayar
              </label>
              <select
                id="mo-method"
                disabled={submitting}
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className={inputCls}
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

        <div>
          <label htmlFor="mo-complaint" className="block text-xs font-semibold text-slate-700">
            Keluhan / Detail Tindakan *
          </label>
          <textarea
            id="mo-complaint"
            required
            rows={2}
            disabled={submitting}
            value={complaint}
            onChange={(e) => setComplaint(e.target.value)}
            placeholder="Contoh: Root Magisk + root hiding m-banking via remote AnyDesk"
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2.5 text-xs text-[#0b1220] placeholder:text-slate-400 focus:border-[#0d9488] focus:outline-none focus:ring-2 focus:ring-[#0d9488]/20 disabled:opacity-50"
          />
        </div>

        <div>
          <label htmlFor="mo-note" className="block text-xs font-semibold text-slate-700">
            Catatan Internal (Opsional)
          </label>
          <input
            id="mo-note"
            disabled={submitting}
            value={adminNote}
            onChange={(e) => setAdminNote(e.target.value)}
            placeholder="Misal: Jadwal malam jam 20.00 WIB"
            className={inputCls}
          />
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="h-9 cursor-pointer rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e]"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={submitting}
            aria-busy={submitting}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-[image:var(--cta-gradient)] px-4 text-xs font-bold text-[#041a14] shadow-xs transition-all hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e] disabled:opacity-50"
          >
            {submitting && <IconLoader2 className="h-3.5 w-3.5 animate-spin" />}
            <span>{submitting ? "Menyimpan..." : "Simpan"}</span>
          </button>
        </div>
      </form>
    </dialog>
  );
}
