"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { updatePopupSetting, type SiteSettingData } from "./actions";
import { ImageUpload } from "@/components/admin/image-upload";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Alert } from "@/components/ui/alert";
import {
  IconArrowRight,
  IconCheck,
  IconAlertCircle,
  IconDeviceFloppy,
  IconLoader2,
  IconSpeakerphone,
} from "@tabler/icons-react";

export function PopupSettingsForm({ initialData }: { initialData: SiteSettingData }) {
  const router = useRouter();
  const [enabled, setEnabled] = React.useState(initialData.popupEnabled);
  const [badge, setBadge] = React.useState(initialData.popupBadge || "Promo Spesial");
  const [title, setTitle] = React.useState(initialData.popupTitle || "");
  const [description, setDescription] = React.useState(initialData.popupDescription || "");
  const [imageUrl, setImageUrl] = React.useState<string | null>(initialData.popupImageUrl || null);
  const [ctaLabel, setCtaLabel] = React.useState(
    initialData.popupCtaLabel || "Konsultasi Sekarang"
  );
  const [ctaHref, setCtaHref] = React.useState(initialData.popupCtaHref || "/#konsultasi");
  const [footnote, setFootnote] = React.useState(initialData.popupFootnote || "");

  const [loading, setLoading] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [successMsg, setSuccessMsg] = React.useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    const fd = new FormData();
    fd.set("popupEnabled", enabled ? "true" : "false");
    fd.set("popupBadge", badge);
    fd.set("popupTitle", title);
    fd.set("popupDescription", description);
    fd.set("popupImageUrl", imageUrl || "");
    fd.set("popupCtaLabel", ctaLabel);
    fd.set("popupCtaHref", ctaHref);
    fd.set("popupFootnote", footnote);

    const res = await updatePopupSetting(fd);
    setLoading(false);

    if (!res.success) {
      setErrorMsg(res.error?.message || "Gagal menyimpan pengaturan popup.");
      return;
    }

    setSuccessMsg(
      enabled
        ? "Popup berhasil disimpan dan AKTIF di halaman Beranda."
        : "Pengaturan popup disimpan (saat ini NONAKTIF)."
    );
    router.refresh();
  };

  const previewPhoto = imageUrl?.trim() || "/images/redesign/hero-android-lab.jpg";

  return (
    <div className="grid grid-cols-1 gap-8 xl:grid-cols-12">
      {/* Left: Editor Form */}
      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs xl:col-span-7"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2E8F0] pb-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F0FDFA] text-[#0F766E]">
              <IconSpeakerphone className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-heading text-base font-bold text-[#0B1220]">
                Popup Promo &amp; Pemberitahuan Beranda
              </h2>
              <p className="text-xs text-[#5B6576]">
                Muncul otomatis di seluruh halaman publik setiap kali halaman dimuat atau di-refresh.
              </p>
            </div>
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2.5 rounded-full border border-[#CBD5E1] bg-[#F4F7F6] px-3.5 py-1.5 text-xs font-semibold text-[#0B1220]">
            <input
              type="checkbox"
              checked={enabled}
              onChange={(e) => setEnabled(e.target.checked)}
              className="h-4 w-4 accent-[#0F766E]"
            />
            <span>{enabled ? "Popup Aktif" : "Popup Nonaktif"}</span>
          </label>
        </div>

        {errorMsg && (
          <Alert variant="danger">
            <IconAlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </Alert>
        )}

        {successMsg && (
          <Alert variant="success">
            <IconCheck className="h-4 w-4 shrink-0" />
            <span>{successMsg}</span>
          </Alert>
        )}

        <ImageUpload
          value={imageUrl}
          onChange={setImageUrl}
          label="Foto / Poster Popup"
          helperText="Kosongkan untuk memakai foto default TechFixSoftware (/images/redesign/hero-android-lab.jpg)."
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="popup-badge">Label Badge (Opsional)</Label>
            <Input
              id="popup-badge"
              maxLength={50}
              placeholder="Contoh: Promo Akhir Tahun / Pengumuman"
              value={badge}
              onChange={(e) => setBadge(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="popup-cta-label">Teks Tombol CTA</Label>
            <Input
              id="popup-cta-label"
              maxLength={60}
              placeholder="Contoh: Klaim Diskon via WA"
              value={ctaLabel}
              onChange={(e) => setCtaLabel(e.target.value)}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="popup-title">Judul Utama Popup *</Label>
          <Input
            id="popup-title"
            maxLength={120}
            required={enabled}
            placeholder="Contoh: Diskon 20% Servis Root & Custom ROM Remote!"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="popup-description">Deskripsi Promo / Pemberitahuan</Label>
          <Textarea
            id="popup-description"
            rows={3}
            maxLength={500}
            placeholder="Jelaskan detail promo, kode voucher, atau informasi penting operasional..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="popup-cta-href">Link Tujuan Tombol</Label>
            <Input
              id="popup-cta-href"
              placeholder="/#konsultasi atau /kontak atau https://..."
              value={ctaHref}
              onChange={(e) => setCtaHref(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="popup-footnote">Catatan Kaki / Masa Berlaku</Label>
            <Input
              id="popup-footnote"
              maxLength={160}
              placeholder="Contoh: Berlaku 1–15 Desember · Khusus servis remote."
              value={footnote}
              onChange={(e) => setFootnote(e.target.value)}
            />
          </div>
        </div>

        <div className="pt-2">
          <Button type="submit" variant="primary" disabled={loading} className="gap-2">
            {loading ? (
              <>
                <IconLoader2 className="h-4 w-4 animate-spin" />
                <span>Menyimpan...</span>
              </>
            ) : (
              <>
                <IconDeviceFloppy className="h-4 w-4" />
                <span>Simpan Pengaturan Popup</span>
              </>
            )}
          </Button>
        </div>
      </form>

      {/* Right: Live Mini Preview */}
      <div className="space-y-3 xl:col-span-5">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#5B6576]">
          Live Preview Tampilan di Beranda
        </p>
        <div className="overflow-hidden rounded-3xl border border-[#E2E8F0] bg-white shadow-lg">
          <div className="relative h-44 w-full overflow-hidden bg-[#0B1220]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewPhoto}
              alt="Preview foto popup"
              className="h-full w-full object-cover object-center"
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  "linear-gradient(180deg, rgba(11,18,32,0.45) 0%, rgba(11,18,32,0.75) 100%)",
              }}
            />
            <span className="absolute left-4 top-4 rounded-full bg-[#0B1220]/70 px-3 py-1 font-mono text-[10px] font-bold text-[#2DD4BF]">
              TechFixSoftware
            </span>
          </div>

          <div className="p-6">
            {badge && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#0F766E]/25 bg-[#F0FDFA] px-3 py-0.5 text-[11px] font-semibold text-[#0F766E]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#0D9488]" />
                {badge}
              </span>
            )}
            <h3 className="mt-3 font-heading text-xl font-bold leading-snug text-[#0B1220]">
              {title || "Judul Promo atau Pemberitahuan Anda"}
            </h3>
            <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-[#5B6576]">
              {description ||
                "Deskripsi singkat promo diskon atau pemberitahuan operasional akan tampil di sini."}
            </p>
            <div className="mt-5 flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0F766E] px-4 py-2 text-xs font-semibold text-white">
                <span>{ctaLabel || "Konsultasi Sekarang"}</span>
                <IconArrowRight className="h-3.5 w-3.5" />
              </span>
              <span className="text-xs font-medium text-[#5B6576]">Nanti saja</span>
            </div>
            {footnote && (
              <p className="mt-4 border-t border-[#E2E8F0] pt-3 text-[11px] text-[#5B6576]">
                {footnote}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
