import Link from "next/link";
import { IconArrowRight, IconBrandTiktok, IconClock, IconMapPin } from "@tabler/icons-react";
import { BrandLogo } from "@/components/brand-logo";
import { ChatAssistantLazy } from "@/components/public/chat-assistant-lazy";
import { PromoPopup } from "@/components/public/promo-popup";
import { TelegramSecurityNotice } from "@/components/public/telegram-security-notice";
import { getPublicSiteSetting } from "@/lib/public-data";

const PRIMARY_LINKS = [
  { href: "/", label: "Beranda" },
  { href: "/services", label: "Layanan" },
  { href: "/cara-kerja", label: "Cara Kerja" },
  { href: "/diagnosa", label: "Diagnosa" },
  { href: "/articles", label: "Artikel" },
  { href: "/testimonials", label: "Testimoni" },
  { href: "/kontak", label: "Kontak" },
];

const SECONDARY_LINKS = [
  { href: "/cek-servis", label: "Cek Status Servis" },
  { href: "/tentang", label: "Tentang Kami" },
  { href: "/privasi", label: "Kebijakan Privasi" },
  { href: "/ketentuan", label: "Syarat & Ketentuan" },
];

export async function PublicFooter() {
  const setting = await getPublicSiteSetting();
  const whatsappNumber = setting?.whatsappNumber ?? null;

  return (
    <>
      <footer className="public-footer">
        <div className="mx-auto max-w-[1200px] px-4 pt-16 pb-10 lg:px-8 lg:pt-20">
          {/* Top 3-Zone Grid (computer-repair-128 signature accent footer) */}
          <div className="grid grid-cols-1 gap-10 pb-12 lg:grid-cols-12 lg:gap-8">
            {/* Zone 1: Brand & Pitch */}
            <div className="lg:col-span-4">
              <Link href="/" className="inline-block">
                <BrandLogo className="h-10" light />
              </Link>
              <p className="mt-4 max-w-xs text-sm leading-relaxed text-white/85">
                Spesialis servis software Android jarak jauh (remote) sejak 2025.
                Bootloop, unbrick EDL 9008, root Magisk/KernelSU, hingga custom ROM secara transparan.
              </p>
              <div className="mt-4">
                <a
                  href="https://www.tiktok.com/@techfixsoftware.my.id"
                  target="_blank"
                  rel="me noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-white/20"
                >
                  <IconBrandTiktok className="h-4 w-4" />
                  <span>@techfixsoftware.my.id</span>
                </a>
              </div>
            </div>

            {/* Zone 2: Horizontal Primary Nav + Operational Info */}
            <div className="lg:col-span-5">
              <nav aria-label="Navigasi footer utama" className="flex flex-wrap gap-x-6 gap-y-2.5">
                {PRIMARY_LINKS.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    prefetch={true}
                    className="text-sm font-semibold text-white transition-opacity hover:opacity-80"
                  >
                    {item.label}
                  </Link>
                ))}
              </nav>

              <div className="mt-7 grid grid-cols-1 gap-4 border-t border-white/20 pt-6 text-sm text-white/90 sm:grid-cols-2">
                <div className="flex items-start gap-2.5">
                  <IconMapPin className="mt-0.5 h-4 w-4 shrink-0 text-white/80" />
                  <div>
                    <p className="font-semibold text-white">Cakupan Layanan</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-white/80">
                      Remote se-Indonesia (AnyDesk / UltraViewer) &amp; area Rangkasbitung.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <IconClock className="mt-0.5 h-4 w-4 shrink-0 text-white/80" />
                  <div>
                    <p className="font-semibold text-white">Jam Operasional</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-white/80">
                      Setiap hari, 08.00 – 22.00 WIB. Biaya mulai Rp50.000.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Zone 3: Quick Consultation CTA */}
            <div className="lg:col-span-3">
              <p className="font-heading text-base font-bold text-white">
                Butuh Bantuan Cepat?
              </p>
              <p className="mt-2 text-sm leading-relaxed text-white/85">
                Konsultasikan tipe HP &amp; kendala Anda dulu. Harga disepakati sebelum proses dimulai.
              </p>
              <div className="mt-5 flex flex-wrap gap-2.5">
                <Link href="/kontak" className="btn-pill-inverse !min-h-[44px] !px-5 !text-sm">
                  <span>Konsultasi WA</span>
                  <IconArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>

          {/* Security Notice Strip */}
          <div className="pb-6">
            <TelegramSecurityNotice variant="compact" />
          </div>

          {/* Bottom Bar */}
          <div className="flex flex-col items-start justify-between gap-4 border-t border-white/20 pt-6 pb-14 text-xs text-white/80 sm:flex-row sm:items-center sm:pb-0">
            <p>&copy; {new Date().getFullYear()} TechFixSoftware. All rights reserved.</p>
            <div className="flex flex-wrap gap-x-5 gap-y-2">
              {SECONDARY_LINKS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="transition-colors hover:text-white hover:underline"
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </footer>
      <ChatAssistantLazy whatsappNumber={whatsappNumber} />
      <PromoPopup
        enabled={Boolean(setting?.popupEnabled)}
        badge={setting?.popupBadge}
        title={setting?.popupTitle}
        description={setting?.popupDescription}
        imageUrl={setting?.popupImageUrl}
        ctaLabel={setting?.popupCtaLabel}
        ctaHref={setting?.popupCtaHref}
        footnote={setting?.popupFootnote}
      />
    </>
  );
}
