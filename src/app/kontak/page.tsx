import type { Metadata } from "next";
import Link from "next/link";
import { PublicHeader } from "@/components/public/public-header";
import { PublicFooter } from "@/components/public/public-footer";
import { PageHero } from "@/components/public/page-hero";
import { TelegramSecurityNotice } from "@/components/public/telegram-security-notice";
import { ConsultationForm } from "@/components/public/consultation-form";
import { JsonLd } from "@/components/seo/json-ld";
import { TrackedWaLink } from "@/components/seo/tracked-wa-link";
import { getPublicSiteSetting } from "@/lib/public-data";
import { breadcrumb, pageSeo } from "@/lib/seo";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import {
  IconArrowRight,
  IconBrandTiktok,
  IconBrandWhatsapp,
  IconClock,
  IconCreditCard,
  IconDeviceAnalytics,
  IconMapPin,
  IconSearch,
  IconShieldCheck,
  IconTool,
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
    name: `Kontak Kami — ${SITE_NAME}`,
    url: `${SITE_URL}/kontak`,
    isPartOf: { "@id": `${SITE_URL}/#website` },
    mainEntity: { "@id": `${SITE_URL}/#business` },
  };

  const quickResources = [
    {
      icon: IconTool,
      title: "Katalog Layanan",
      desc: "Cek daftar lengkap layanan root, unbrick EDL 9008, fix bootloop, hingga custom ROM.",
      href: "/services",
      cta: "Lihat Katalog",
    },
    {
      icon: IconDeviceAnalytics,
      title: "Diagnosa 30 Detik",
      desc: "Simulasikan gejala perangkat Anda untuk mengetahui estimasi tindakan & risiko data.",
      href: "/diagnosa",
      cta: "Mulai Diagnosa",
    },
    {
      icon: IconSearch,
      title: "Cek Status Servis",
      desc: "Pantau progres penanganan perangkat Anda secara real-time memakai kode servis.",
      href: "/cek-servis",
      cta: "Lacak Servis",
    },
  ];

  return (
    <div className="page-canvas min-h-screen bg-white">
      <PublicHeader active="kontak" overlay />

      <PageHero
        eyebrow="Konsultasi & Dukungan Remote"
        title={`Kontak & Konsultasi ${SITE_NAME}`}
        description="Sampaikan merek, tipe HP, dan kronologi kerusakan software Android Anda melalui form konsultasi atau WhatsApp langsung. Estimasi biaya dan risiko data dijelaskan di awal sebelum pengerjaan dimulai."
        breadcrumbs={[
          { label: "Beranda", href: "/" },
          { label: "Kontak" },
        ]}
      />

      <main id="main">
        <JsonLd data={contactLd} />
        <JsonLd
          data={breadcrumb([
            { name: "Beranda", path: "/" },
            { name: "Kontak", path: "/kontak" },
          ])}
        />

        {/* 2-Column Split (computer-repair-128 /contact-us pattern) */}
        <section className="mx-auto grid max-w-[1200px] grid-cols-1 gap-10 px-4 py-16 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:py-20">
          <div className="lg:col-span-7">
            <ConsultationForm
              whatsappConfigured={whatsappConfigured}
              whatsappNumber={whatsappNumber}
              headingAs="h2"
            />
          </div>

          <div className="space-y-6 lg:col-span-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#0F766E]">
                Dukungan Setiap Hari
              </p>
              <h2 className="mt-2 font-heading text-2xl font-bold text-[#0B1220] sm:text-3xl">
                Informasi Layanan &amp; Operasional
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#5B6576]">
                Semua layanan ditangani langsung oleh teknisi tanpa perantara. Respon cepat di jam
                operasional.
              </p>
            </div>

            <ul className="space-y-5 border-y border-[#E2E8F0] py-6 text-sm">
              <li className="flex items-start gap-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F0FDFA] text-[#0F766E]">
                  <IconClock className="h-5 w-5" />
                </span>
                <div>
                  <p className="font-heading font-bold text-[#0B1220]">Jam Operasional</p>
                  <p className="mt-0.5 text-[#5B6576]">
                    Setiap hari, Senin – Minggu pukul 08.00 – 22.00 WIB.
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F0FDFA] text-[#0F766E]">
                  <IconMapPin className="h-5 w-5" />
                </span>
                <div>
                  <p className="font-heading font-bold text-[#0B1220]">Cakupan Wilayah</p>
                  <p className="mt-0.5 text-[#5B6576]">
                    Remote jarak jauh (AnyDesk/UltraViewer/TeamViewer) ke seluruh Indonesia. Tatap
                    muka menyesuaikan area Rangkasbitung &amp; Jabodetabek, tanpa toko fisik.
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F0FDFA] text-[#0F766E]">
                  <IconCreditCard className="h-5 w-5" />
                </span>
                <div>
                  <p className="font-heading font-bold text-[#0B1220]">Biaya &amp; Pembayaran</p>
                  <p className="mt-0.5 text-[#5B6576]">
                    Mulai dari Rp50.000, disepakati di muka via WhatsApp. Mendukung Transfer Bank,
                    QRIS, dan E-Wallet.
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F0FDFA] text-[#0F766E]">
                  <IconShieldCheck className="h-5 w-5" />
                </span>
                <div>
                  <p className="font-heading font-bold text-[#0B1220]">Privasi &amp; Ketentuan</p>
                  <p className="mt-0.5 text-[#5B6576]">
                    Baca{" "}
                    <Link href="/privasi" className="font-semibold text-[#0F766E] hover:underline">
                      Kebijakan Privasi
                    </Link>{" "}
                    dan{" "}
                    <Link href="/ketentuan" className="font-semibold text-[#0F766E] hover:underline">
                      Syarat &amp; Ketentuan
                    </Link>
                    .
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F0FDFA] text-[#0F766E]">
                  <IconBrandTiktok className="h-5 w-5" />
                </span>
                <div>
                  <p className="font-heading font-bold text-[#0B1220]">TikTok Resmi</p>
                  <p className="mt-0.5 text-[#5B6576]">
                    <a
                      href="https://www.tiktok.com/@techfixsoftware.my.id"
                      target="_blank"
                      rel="me noopener noreferrer"
                      className="font-semibold text-[#0F766E] hover:underline"
                    >
                      @techfixsoftware.my.id
                    </a>
                  </p>
                </div>
              </li>
            </ul>

            {directWaUrl && (
              <TrackedWaLink
                href={directWaUrl}
                source="kontak_direct_wa"
                label="kontak_page"
                complaintHint="Klik tombol WhatsApp langsung di halaman /kontak"
                className="btn-pill-primary w-full"
              >
                <IconBrandWhatsapp className="h-5 w-5" />
                <span>Chat WhatsApp Langsung</span>
              </TrackedWaLink>
            )}
          </div>
        </section>

        {/* Official Telegram Security Notice */}
        <section className="mx-auto max-w-[1200px] px-4 pb-16 lg:px-8">
          <TelegramSecurityNotice variant="full" />
        </section>

        {/* Lower Dark Navy Resources Band (computer-repair-128 /contact-us signature) */}
        <section className="band-navy band-rounded-t py-16 lg:py-24">
          <div className="mx-auto max-w-[1200px] px-4 lg:px-8">
            <div className="max-w-xl">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2DD4BF]">
                Akses Cepat
              </p>
              <h2 className="mt-2 font-heading text-2xl font-bold text-white sm:text-3xl">
                Alat Bantu Sebelum &amp; Sesudah Konsultasi
              </h2>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
              {quickResources.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="group flex flex-col justify-between rounded-2xl bg-white p-7 text-[#0B1220] transition-transform duration-200 hover:-translate-y-1"
                >
                  <div>
                    <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#0F766E]/30 bg-[#F0FDFA] text-[#0F766E]">
                      <item.icon className="h-5 w-5" />
                    </span>
                    <h3 className="mt-4 font-heading text-lg font-bold text-[#0B1220]">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#5B6576]">{item.desc}</p>
                  </div>
                  <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F766E]">
                    <span>{item.cta}</span>
                    <IconArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
