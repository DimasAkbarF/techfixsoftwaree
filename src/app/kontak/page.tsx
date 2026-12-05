import type { Metadata } from "next";
import Link from "next/link";
import { PublicHeader } from "@/components/public/public-header";
import { PublicFooter } from "@/components/public/public-footer";
import { ConsultationForm } from "@/components/public/consultation-form";
import { JsonLd } from "@/components/seo/json-ld";
import { TrackedWaLink } from "@/components/seo/tracked-wa-link";
import { getPublicSiteSetting } from "@/lib/public-data";
import { breadcrumb, pageSeo } from "@/lib/seo";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import {
  IconBrandWhatsapp,
  IconClock,
  IconCreditCard,
  IconMapPin,
  IconShieldCheck,
} from "@tabler/icons-react";

export const revalidate = 300;

export const metadata: Metadata = pageSeo({
  title: `Kontak & Konsultasi WhatsApp — ${SITE_NAME}`,
  description:
    "Hubungi TechFixSoftware via WhatsApp atau form konsultasi servis software Android remote se-Indonesia. Jam operasional 08.00–22.00 WIB, mulai Rp50.000.",
  path: "/kontak",
});

export default async function KontakPage() {
  const setting = await getPublicSiteSetting();
  const whatsappNumber = setting?.whatsappNumber ?? null;
  const whatsappConfigured = Boolean(whatsappNumber);
  const cleanWa = whatsappNumber ? whatsappNumber.replace(/\D/g, "").replace(/^0/, "62") : "";
  const directWaUrl = cleanWa
    ? `https://wa.me/${cleanWa}?text=${encodeURIComponent(
        "Halo TechFixSoftware, saya ingin konsultasi servis software Android."
      )}`
    : null;

  const contactLd = {
    "@context": "https://schema.org",
    "@type": "ContactPage",
    name: `Kontak & Konsultasi ${SITE_NAME}`,
    url: `${SITE_URL}/kontak`,
    mainEntity: { "@id": `${SITE_URL}/#business` },
  };

  return (
    <div className="page-canvas min-h-screen">
      <PublicHeader active="kontak" />

      <section className="page-header">
        <div className="relative z-[1] mx-auto max-w-[1200px] px-4 py-10 lg:px-8">
          <div className="max-w-2xl">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-[#34d399]">
              Konsultasi &amp; Dukungan Remote
            </p>
            <h1 className="mt-2 font-heading text-3xl font-bold tracking-tight text-white">
              Kontak &amp; Konsultasi {SITE_NAME}
            </h1>
            <p className="mt-2 text-base leading-relaxed text-white/75">
              Sampaikan merek, tipe HP, dan kronologi kerusakan software Android Anda melalui form
              konsultasi atau WhatsApp langsung. Estimasi biaya dan risiko data dijelaskan di awal
              sebelum pengerjaan dimulai.
            </p>
          </div>
        </div>
      </section>

      <main id="main" className="mx-auto max-w-[1200px] px-4 py-10 lg:px-8">
        <JsonLd data={contactLd} />
        <JsonLd
          data={breadcrumb([
            { name: "Beranda", path: "/" },
            { name: "Kontak", path: "/kontak" },
          ])}
        />

        <div className="grid gap-10 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-5">
            <div className="rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 space-y-5">
              <h2 className="font-heading text-xl font-bold text-[var(--color-primary)]">
                Informasi Layanan &amp; Operasional
              </h2>

              <ul className="space-y-4 text-sm text-[var(--color-fg)]">
                <li className="flex items-start gap-3">
                  <IconClock className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-primary)]" />
                  <div>
                    <p className="font-semibold">Jam Operasional</p>
                    <p className="text-[var(--color-muted)]">
                      Setiap hari, Senin – Minggu pukul 08.00 – 22.00 WIB.
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <IconMapPin className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-primary)]" />
                  <div>
                    <p className="font-semibold">Cakupan Wilayah</p>
                    <p className="text-[var(--color-muted)]">
                      Remote (jarak jauh via AnyDesk/UltraViewer/TeamViewer) ke seluruh Indonesia.
                      Tatap muka (offline) menyesuaikan area Rangkasbitung &amp; Jabodetabek sesuai
                      kesepakatan, tanpa toko fisik.
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <IconCreditCard className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-primary)]" />
                  <div>
                    <p className="font-semibold">Biaya &amp; Pembayaran</p>
                    <p className="text-[var(--color-muted)]">
                      Biaya mulai dari Rp50.000, disepakati di muka via WhatsApp. Pembayaran
                      mendukung Transfer Bank, QRIS, dan E-Wallet.
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <IconShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-primary)]" />
                  <div>
                    <p className="font-semibold">Privasi &amp; Ketentuan</p>
                    <p className="text-[var(--color-muted)]">
                      Baca{" "}
                      <Link href="/privasi" className="underline hover:text-[var(--color-primary)]">
                        Kebijakan Privasi
                      </Link>{" "}
                      dan{" "}
                      <Link
                        href="/ketentuan"
                        className="underline hover:text-[var(--color-primary)]"
                      >
                        Syarat &amp; Ketentuan
                      </Link>{" "}
                      sebelum memulai sesi remote.
                    </p>
                  </div>
                </li>
              </ul>

              {directWaUrl && (
                <TrackedWaLink
                  href={directWaUrl}
                  source="kontak_direct"
                  complaintHint="Klik Chat Langsung via WhatsApp di halaman /kontak"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-bg)] px-4 py-2.5 text-sm font-semibold text-[var(--color-primary)] transition-colors hover:bg-[var(--color-surface)]"
                >
                  <IconBrandWhatsapp className="h-4 w-4 text-[#16a34a]" />
                  Chat Langsung via WhatsApp
                </TrackedWaLink>
              )}
            </div>
          </div>

          <div className="lg:col-span-7">
            <ConsultationForm
              whatsappConfigured={whatsappConfigured}
              whatsappNumber={whatsappNumber}
              headingAs="h2"
            />
          </div>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
