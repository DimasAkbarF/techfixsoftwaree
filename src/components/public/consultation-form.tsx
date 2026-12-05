"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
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
}

export function ConsultationForm({
  serviceId,
  serviceName,
  whatsappConfigured = true,
  whatsappNumber,
  headingAs = "h3",
}: ConsultationFormProps) {
  const Heading = headingAs;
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

      // Success: Lead saved in DB! Now redirect to WhatsApp
      trackEvent("lead_form_submit", { service: serviceName || "general" });
      setRedirectUrl(data.data.whatsappUrl);
      window.location.href = data.data.whatsappUrl;
    } catch {
      setLoading(false);
      setErrorMsg("Koneksi gagal. Pastikan jaringan internet Anda aktif.");
    }
  };

  return (
    <div className="border border-[var(--color-border)] bg-[var(--color-surface)]/90 p-6 rounded-[var(--radius)]">
      <div className="mb-5">
        <Heading className="font-heading text-lg font-bold text-[var(--color-primary)]">
          Form Konsultasi Servis
        </Heading>
        <p className="text-xs text-[var(--color-muted)] mt-1">
          {serviceName
            ? `Konsultasi khusus untuk penanganan: ${serviceName}`
            : "Ceritakan kendala perangkat Android Anda untuk konsultasi langsung via WhatsApp."}
        </p>
      </div>

      {!whatsappConfigured && (
        <Alert variant="warning" className="mb-4">
          <IconAlertCircle className="w-5 h-5 shrink-0" />
          <span>
            Nomor WhatsApp konsultasi sedang dalam konfigurasi admin. Form dinonaktifkan sementara.
          </span>
        </Alert>
      )}

      {errorMsg && (
        <Alert variant="danger" className="mb-4">
          <IconAlertCircle className="w-5 h-5 shrink-0" />
          <span>{errorMsg}</span>
        </Alert>
      )}

      {redirectUrl && (
        <div className="mb-4 p-4 border border-[#CEEAD6] bg-[#E6F4EA] rounded-[var(--radius)] text-sm space-y-2">
          <div className="flex items-center gap-2 text-[var(--color-success)] font-medium">
            <IconCheck className="w-5 h-5" />
            <span>Data konsultasi tersimpan! Mengarahkan ke WhatsApp...</span>
          </div>
          <p className="text-xs text-[var(--color-muted)]">
            Jika WhatsApp tidak terbuka otomatis:
          </p>
          <a
            href={redirectUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-accent)] hover:underline"
          >
            <span>Buka WhatsApp Sekarang</span>
            <IconExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Honeypot anti-bot: tersembunyi dari manusia & pembaca layar */}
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

        <div className="space-y-1.5">
          <Label htmlFor="lead-name">Nama Anda *</Label>
          <Input
            id="lead-name"
            required
            maxLength={100}
            placeholder="Contoh: Budi"
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={loading || !whatsappConfigured}
          />
          {fieldErrors.name && (
            <p className="text-xs text-[var(--color-danger)]">{fieldErrors.name}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="lead-phone">Nomor WhatsApp *</Label>
          <Input
            id="lead-phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            required
            maxLength={20}
            placeholder="Contoh: 081234567890"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            disabled={loading || !whatsappConfigured}
          />
          {fieldErrors.phone && (
            <p className="text-xs text-[var(--color-danger)]">{fieldErrors.phone}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="lead-device">Tipe Perangkat Android *</Label>
          <Input
            id="lead-device"
            required
            maxLength={120}
            placeholder="Contoh: Xiaomi Redmi Note 10 Pro / Samsung A52"
            value={deviceType}
            onChange={(e) => setDeviceType(e.target.value)}
            disabled={loading || !whatsappConfigured}
          />
          {fieldErrors.deviceType && (
            <p className="text-xs text-[var(--color-danger)]">{fieldErrors.deviceType}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <div className="flex items-baseline justify-between gap-2">
            <Label htmlFor="lead-complaint">Keluhan / Gejala Kerusakan *</Label>
            <span className="font-mono text-[11px] text-[var(--color-muted)]">
              {complaint.length}/1000
            </span>
          </div>
          <Textarea
            id="lead-complaint"
            required
            rows={3}
            maxLength={1000}
            placeholder="Contoh: Tiba-tiba mati dan stuck di logo setelah update sistem..."
            value={complaint}
            onChange={(e) => setComplaint(e.target.value)}
            disabled={loading || !whatsappConfigured}
          />
          {fieldErrors.complaint && (
            <p className="text-xs text-[var(--color-danger)]">{fieldErrors.complaint}</p>
          )}
        </div>

        <Button
          type="submit"
          variant="primary"
          className="w-full gap-2 mt-2"
          disabled={loading || !whatsappConfigured}
          aria-busy={loading}
        >
          {loading ? (
            <>
              <IconLoader2 className="w-4 h-4 animate-spin" />
              Menyimpan & Menghubungkan...
            </>
          ) : (
            <>
              <IconBrandWhatsapp className="w-5 h-5" />
              Lanjut Konsultasi WhatsApp
            </>
          )}
        </Button>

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
            className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-bg)] px-4 py-2.5 text-xs font-semibold text-[var(--color-primary)] transition-colors hover:bg-[var(--color-surface)]"
          >
            <IconBrandWhatsapp className="h-4 w-4 text-[#16a34a]" />
            Atau Chat WhatsApp Langsung (1 Klik)
          </TrackedWaLink>
        )}

        <p className="text-center text-[11px] text-[var(--color-muted)] leading-relaxed">
          Kesepakatan harga final dilakukan personal via WhatsApp. Tanpa toko fisik.
        </p>
      </form>
    </div>
  );
}
