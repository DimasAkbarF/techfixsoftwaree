import Link from "next/link";
import { IconAlertTriangle, IconShieldCheck } from "@tabler/icons-react";

export function TelegramSecurityNotice({
  variant = "full",
}: {
  variant?: "full" | "compact";
}) {
  if (variant === "compact") {
    return (
      <div
        role="note"
        aria-label="Pemberitahuan keamanan channel Telegram TechFixSoftware"
        className="flex items-start gap-3 rounded-2xl border border-white/20 bg-[#0B1220]/35 px-4 py-3 text-xs leading-relaxed text-white/90"
      >
        <IconAlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#FCD34D]" aria-hidden="true" />
        <p>
          <strong className="font-semibold text-white">Peringatan Resmi:</strong> Channel Telegram{" "}
          <span className="font-mono font-semibold text-white">@TechFixSoftware</span> telah diretas
          sejak 17 Juli 2025. Jangan mengunduh file <span className="font-mono">.rar</span> atau
          bertransaksi di sana. Konsultasi resmi hanya melalui website ini &amp;{" "}
          <Link href="/kontak" className="font-semibold text-white underline underline-offset-2">
            WhatsApp resmi
          </Link>
          .
        </p>
      </div>
    );
  }

  return (
    <aside
      aria-labelledby="telegram-security-notice-title"
      className="rounded-3xl border border-[#B3261E]/25 bg-[#FEF2F2] p-6 sm:p-8"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <span
          aria-hidden="true"
          className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#B3261E] text-white shadow-xs"
        >
          <IconAlertTriangle className="h-6 w-6" />
        </span>

        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-[#B3261E]/10 px-3 py-0.5 text-xs font-bold uppercase tracking-wider text-[#B3261E]">
              Pemberitahuan Keamanan Resmi
            </span>
            <span className="font-mono text-xs text-[#7F1D1D]">
              Insiden sejak 17 Juli 2025
            </span>
          </div>

          <h2
            id="telegram-security-notice-title"
            className="font-heading text-xl font-bold leading-snug text-[#0B1220]"
          >
            Channel Telegram <span className="font-mono text-[#B3261E]">@TechFixSoftware</span>{" "}
            Telah Diretas (Diambil Alih)
          </h2>

          <p className="text-sm leading-relaxed text-[#374151]">
            Kami informasikan bahwa channel Telegram{" "}
            <strong className="font-semibold text-[#0B1220]">@TechFixSoftware</strong> sudah tidak
            berada dalam kendali kami sejak <strong className="text-[#0B1220]">17 Juli 2025</strong>
            . Seluruh postingan file <span className="font-mono font-semibold">.rar</span>{" "}
            berpassword maupun tautan yang muncul setelah tanggal tersebut{" "}
            <strong className="text-[#B3261E]">bukan dari TechFixSoftware</strong> — mohon jangan
            mengunduh file atau bertransaksi melalui channel tersebut.
          </p>

          <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#0F766E]/20 bg-white px-4 py-3 text-xs leading-relaxed text-[#0B1220]">
            <IconShieldCheck className="h-5 w-5 shrink-0 text-[#0F766E]" aria-hidden="true" />
            <span>
              Seluruh dokumentasi testimoni di situs ini adalah{" "}
              <strong>arsip asli TechFixSoftware sebelum kejadian hack (Januari – April 2025)</strong>.
              Komunikasi &amp; pemesanan resmi hanya melalui website ini dan{" "}
              <Link href="/kontak" className="font-semibold text-[#0F766E] underline">
                WhatsApp resmi di halaman Kontak
              </Link>
              .
            </span>
          </div>
        </div>
      </div>
    </aside>
  );
}
