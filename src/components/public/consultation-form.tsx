"use client";

import * as React from "react";
import { Alert } from "@/components/ui/alert";
import { trackEvent } from "@/components/seo/google-analytics";
import { TrackedWaLink } from "@/components/seo/tracked-wa-link";
import {
  IconBrandWhatsapp,
  IconLoader2,
  IconAlertCircle,
  IconCheck,
  IconExternalLink,
} from "@tabler/icons-react";

interface ConsultationFormProps {
  serviceId?: string;
  serviceName?: string;
  whatsappConfigured?: boolean;
  whatsappNumber?: string | null;
  headingAs?: "h2" | "h3";
  variant?: "light" | "dark";
}

export function ConsultationForm({
  serviceId,
  serviceName,
  whatsappConfigured = true,
  whatsappNumber,
  headingAs = "h3",
  variant = "light",
}: ConsultationFormProps) {
  const Heading = headingAs;
  const isDark = variant === "dark";

  const [name, setName] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [deviceType, setDeviceType] = React.useState("");
  const [complaint, setComplaint] = React.useState("");
  const [website, setWebsite] = React.useState(""); // honeypot anti-bot
  const [loading, setLoading] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});
  const [redirectUrl, setRedirectUrl] = React.useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!whatsappConfigured) return;

    setLoading(true);
    setErrorMsg(null);
    setFieldErrors({});

    try {
      const response = await fetch("/api/v1/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          phone,
          deviceType,
          complaint,
          serviceId: serviceId || null,
          website,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        setLoading(false);
        if (data.error?.code === "VALIDATION_ERROR" && data.error.details) {
          const errors: Record<string, string> = {};
          data.error.details.forEach((d: { field: string; message: string }) => {
            errors[d.field] = d.message;
          });
          setFieldErrors(errors);
        }
        setErrorMsg(data.error?.message || "Gagal memproses konsultasi.");
        return;
      }

      trackEvent("lead_form_submit", { service: serviceName || "general" });
      setRedirectUrl(data.data.whatsappUrl);
      window.location.href = data.data.whatsappUrl;
    } catch {
      setLoading(false);
      setErrorMsg("Koneksi gagal. Pastikan jaringan internet Anda aktif.");
    }
  };

  const labelClass = isDark
    ? "block text-xs font-medium text-white/80"
    : "block text-xs font-semibold text-[#0B1220]";

  const inputClass = isDark
    ? "w-full rounded-full border border-white/25 bg-white/[0.06] px-4 py-3 text-sm text-white placeholder:text-white/45 transition-colors focus:border-[#2DD4BF] focus:bg-white/[0.1] focus:outline-none disabled:opacity-50"
    : "w-full rounded-full border border-[#CBD5E1] bg-white px-4 py-3 text-sm text-[#0B1220] placeholder:text-[#94A3B8] transition-colors focus:border-[#0F766E] focus:outline-none disabled:opacity-50";

  const textareaClass = isDark
    ? "w-full rounded-2xl border border-white/25 bg-white/[0.06] px-4 py-3 text-sm text-white placeholder:text-white/45 transition-colors focus:border-[#2DD4BF] focus:bg-white/[0.1] focus:outline-none disabled:opacity-50"
    : "w-full rounded-2xl border border-[#CBD5E1] bg-white px-4 py-3 text-sm text-[#0B1220] placeholder:text-[#94A3B8] transition-colors focus:border-[#0F766E] focus:outline-none disabled:opacity-50";

  return (
    <div
      className={
        isDark
          ? "space-y-5"
          : "rounded-2xl border border-[#E2E8F0] bg-[#F4F7F6] p-6 sm:p-8"
      }
    >
      {!isDark && (
        <div className="mb-6">
          <Heading className="font-heading text-xl font-bold text-[#0B1220]">
            Form Konsultasi Servis
          </Heading>
          <p className="mt-1.5 text-sm text-[#5B6576]">
            {serviceName
              ? `Konsultasi khusus untuk penanganan: ${serviceName}`
              : "Ceritakan kendala perangkat Android Anda untuk konsultasi langsung via WhatsApp."}
          </p>
        </div>
      )}

      {!whatsappConfigured && (
        <Alert variant="warning" className="mb-4">
          <IconAlertCircle className="h-5 w-5 shrink-0" />
          <span>
            Nomor WhatsApp konsultasi sedang dalam konfigurasi admin. Form dinonaktifkan sementara.
          </span>
        </Alert>
      )}

      {errorMsg && (
        <Alert variant="danger" className="mb-4">
          <IconAlertCircle className="h-5 w-5 shrink-0" />
          <span>{errorMsg}</span>
        </Alert>
      )}

      {redirectUrl && (
        <div className="mb-4 space-y-2 rounded-2xl border border-[#10B981]/30 bg-[#0F766E]/15 p-4 text-sm">
          <div className={`flex items-center gap-2 font-medium ${isDark ? "text-[#2DD4BF]" : "text-[#0F766E]"}`}>
            <IconCheck className="h-5 w-5" />
            <span>Data konsultasi tersimpan! Mengarahkan ke WhatsApp...</span>
          </div>
          <p className={`text-xs ${isDark ? "text-white/70" : "text-[#5B6576]"}`}>
            Jika WhatsApp tidak terbuka otomatis:
          </p>
          <a
            href={redirectUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={`inline-flex items-center gap-1.5 text-xs font-semibold hover:underline ${isDark ? "text-[#2DD4BF]" : "text-[#0F766E]"}`}
          >
            <span>Buka WhatsApp Sekarang</span>
            <IconExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="sr-only" aria-hidden="true">
          <label htmlFor="lead-website">Website</label>
          <input
            id="lead-website"
            name="website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="lead-name" className={labelClass}>
              Nama Anda *
            </label>
            <input
              id="lead-name"
              required
              maxLength={100}
              placeholder="Contoh: Budi"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={loading || !whatsappConfigured}
              className={inputClass}
            />
            {fieldErrors.name && (
              <p className="text-xs text-[#F87171]">{fieldErrors.name}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="lead-phone" className={labelClass}>
              Nomor WhatsApp *
            </label>
            <input
              id="lead-phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              required
              maxLength={20}
              placeholder="081234567890"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              disabled={loading || !whatsappConfigured}
              className={inputClass}
            />
            {fieldErrors.phone && (
              <p className="text-xs text-[#F87171]">{fieldErrors.phone}</p>
            )}
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="lead-device" className={labelClass}>
            Merek &amp; Tipe Perangkat Android *
          </label>
          <input
            id="lead-device"
            required
            maxLength={120}
            placeholder="Contoh: Xiaomi Redmi Note 10 Pro / Poco F5 / Samsung A54"
            value={deviceType}
            onChange={(e) => setDeviceType(e.target.value)}
            disabled={loading || !whatsappConfigured}
            className={inputClass}
          />
          {fieldErrors.deviceType && (
            <p className="text-xs text-[#F87171]">{fieldErrors.deviceType}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <div className="flex items-baseline justify-between gap-2">
            <label htmlFor="lead-complaint" className={labelClass}>
              Keluhan / Gejala Kerusakan *
            </label>
            <span className={`font-mono text-[11px] ${isDark ? "text-white/50" : "text-[#5B6576]"}`}>
              {complaint.length}/1000
            </span>
          </div>
          <textarea
            id="lead-complaint"
            required
            rows={3}
            maxLength={1000}
            placeholder="Contoh: Tiba-tiba mati dan stuck di logo setelah update sistem..."
            value={complaint}
            onChange={(e) => setComplaint(e.target.value)}
            disabled={loading || !whatsappConfigured}
            className={textareaClass}
          />
          {fieldErrors.complaint && (
            <p className="text-xs text-[#F87171]">{fieldErrors.complaint}</p>
          )}
        </div>

        <button
          type="submit"
          disabled={loading || !whatsappConfigured}
          aria-busy={loading}
          className="btn-pill-primary mt-2 w-full cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? (
            <>
              <IconLoader2 className="h-4 w-4 animate-spin" />
              <span>Menyimpan &amp; Menghubungkan...</span>
            </>
          ) : (
            <>
              <IconBrandWhatsapp className="h-5 w-5" />
              <span>Lanjut Konsultasi WhatsApp</span>
            </>
          )}
        </button>

        {whatsappConfigured && whatsappNumber && (
          <TrackedWaLink
            href={`https://wa.me/${whatsappNumber.replace(/\D/g, "").replace(/^0/, "62")}?text=${encodeURIComponent(
              serviceName
                ? `Halo TechFixSoftware, saya ingin konsultasi langsung terkait ${serviceName}.`
                : "Halo TechFixSoftware, saya ingin konsultasi servis software Android."
            )}`}
            source="consultation_form_direct"
            label={serviceName || "general"}
            complaintHint={
              serviceName
                ? `Klik Chat WA 1-Klik pada layanan: ${serviceName}`
                : "Klik Chat WA 1-Klik di form konsultasi"
            }
            className={[
              "mt-2 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border px-4 py-2.5 text-xs font-semibold transition-colors",
              isDark
                ? "border-white/25 bg-transparent text-white hover:bg-white/10"
                : "border-[#CBD5E1] bg-white text-[#0B1220] hover:border-[#0F766E] hover:text-[#0F766E]",
            ].join(" ")}
          >
            <IconBrandWhatsapp className="h-4 w-4 text-[#22C55E]" />
            <span>Atau Chat WhatsApp Langsung (1 Klik)</span>
          </TrackedWaLink>
        )}

        <p className={`text-center text-[11px] leading-relaxed ${isDark ? "text-white/60" : "text-[#5B6576]"}`}>
          Kesepakatan harga final dilakukan personal via WhatsApp. Tanpa toko fisik.
        </p>
      </form>
    </div>
  );
}
