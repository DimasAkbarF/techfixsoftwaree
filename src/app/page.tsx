import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  getPublicSiteSetting,
  getPublishedArticles,
  getPublishedServices,
  getPublishedTestimonials,
} from "@/lib/public-data";
import { PublicHeader } from "@/components/public/public-header";
import { PublicFooter } from "@/components/public/public-footer";
import { ConsultationForm } from "@/components/public/consultation-form";
import { TestimonialTabs } from "@/components/public/testimonial-tabs";
import { FaqAccordion } from "@/components/public/faq-accordion";
import { Reveal } from "@/components/public/reveal";
import { AnimatedCounter } from "@/components/public/animated-counter";
import { PromoPopup } from "@/components/public/promo-popup";
import { BRAND_PROFILES } from "@/lib/brands";
import { leadParagraph, pageSeo } from "@/lib/seo";
import { JsonLd } from "@/components/seo/json-ld";
import { IconArrowRight, IconShieldCheck } from "@tabler/icons-react";

export const revalidate = 300;

export const metadata: Metadata = pageSeo({
  title: "Jasa Root, Unbrick & Fix Bootloop Android — TechFixSoftware",
  description:
    "Jasa root Android (Magisk/KernelSU), unbrick EDL 9008, fix bootloop, custom ROM & flash firmware secara remote se-Indonesia. Konsultasi WA, mulai Rp50.000.",
  path: "/",
});

const METRICS = [
  {
    value: "2025",
    label: "Melayani Sejak 2025",
    description:
      "Konsisten menangani perbaikan software Android secara remote ke seluruh Indonesia serta tatap muka area Rangkasbitung.",
  },
  {
    value: "100%",
    label: "Remote Live Transparan",
    description:
      "Seluruh tahapan flashing, unbrick, hingga root dijalankan langsung di layar PC Anda via AnyDesk atau UltraViewer.",
  },
  {
    value: "10+",
    label: "Merek Android Didukung",
    description:
      "Menangani Xiaomi, Poco, Samsung, Google Pixel, Realme, Oppo, Vivo, Asus ROG, OnePlus, Infinix, dan perangkat Android lain.",
  },
] as const;

const FEATURED_ROMS = [
  { name: "LineageOS", src: "/roms/lineageos.png" },
  { name: "PixelOS", src: "/roms/pixelos.png" },
  { name: "crDroid", src: "/roms/crdroid.png" },
  { name: "Evolution X", src: "/roms/evolutionx.png" },
  { name: "ArrowOS", src: "/roms/arrowos.png" },
  { name: "DerpFest", src: "/roms/derpfest.png" },
  { name: "PixelExperience", src: "/roms/pixelexperience.png" },
  { name: "RisingOS", src: "/roms/risingos.png" },
] as const;

const HOME_FAQS = [
  {
    question: "Apa itu TechFixSoftware dan layanan apa yang disediakan?",
    answer:
      "TechFixSoftware adalah spesialis servis software Android profesional yang melayani perbaikan secara remote jarak jauh ke seluruh Indonesia dan tatap muka di Rangkasbitung. Layanan meliputi perbaikan bootloop, hardbrick/unbrick (EDL/Fastboot), stuck logo, flashing firmware resmi, root Magisk/KernelSU, install custom ROM, unlock bootloader (UBL), bypass FRP, dan downgrade Android.",
  },
  {
    question: "Bagaimana cara kerja servis software Android jarak jauh (remote)?",
    answer:
      "Klien cukup menyediakan PC/Laptop Windows dan kabel data USB. Teknisi TechFixSoftware akan menghubungkan sistem melalui aplikasi remote seperti UltraViewer, AnyDesk, atau TeamViewer untuk melakukan diagnosa dan eksekusi flashing langsung di komputer klien.",
  },
  {
    question: "Berapa biaya servis software Android di TechFixSoftware?",
    answer:
      "Biaya servis mulai dari Rp50.000 tergantung tingkat kerusakan dan tipe perangkat. Biaya final disepakati di muka via konsultasi WhatsApp sebelum pengerjaan dimulai, tanpa biaya tersembunyi.",
  },
  {
    question: "Apakah servis software Android secara remote aman?",
    answer:
      "Sangat aman. Klien dapat memantau setiap langkah yang dilakukan teknisi secara langsung di layar komputer mereka secara real-time.",
  },
  {
    question: "Merek HP Android apa saja yang bisa diperbaiki di TechFixSoftware?",
    answer:
      "Hampir semua merek Android dapat ditangani, termasuk Xiaomi, Redmi, Poco, Samsung, Realme, Oppo, Vivo, Asus ROG/Zenfone, Infinix, Tecno, Google Pixel, OnePlus, dan Motorola.",
  },
] as const;

function formatDate(date: Date | string | null) {
  if (!date) return "Baru saja";
  return new Date(date).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export default async function Home() {
  const [allServices, allTestimonials, allArticles, setting] = await Promise.all([
    getPublishedServices(),
    getPublishedTestimonials(),
    getPublishedArticles(),
    getPublicSiteSetting(),
  ]);

  const heroStripServices = allServices.slice(0, 4);
  const gridServices = allServices.slice(0, 6);
  const tabTestimonials = allTestimonials.slice(0, 3).map((t) => ({
    id: t.id,
    customerName: t.customerName,
    serviceName: t.deviceType ?? null,
    content: t.review,
    rating: t.rating ?? 5,
    imageUrl: t.imageUrl ?? null,
  }));
  const latestArticles = allArticles.slice(0, 3);
  const priceLabel = setting?.minPriceLabel || "mulai dari Rp50.000";
  const whatsappConfigured = Boolean(setting?.whatsappNumber?.trim());

  const homeFaqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: HOME_FAQS.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };

  return (
    <div className="page-canvas-hero min-h-screen bg-white">
      <JsonLd data={homeFaqLd} />
      <PublicHeader active="beranda" overlay />

      <main id="main">
        {/* =================================================================
            BAND 1–2: Full-Bleed Dark Photo Hero (computer-repair-128)
            ================================================================= */}
        <section className="page-hero-dark relative min-h-[640px] pt-32 pb-40 lg:min-h-[720px] lg:pt-40 lg:pb-48">
          <div className="absolute inset-0 z-0" aria-hidden="true">
            <Image
              src="/images/redesign/hero-android-lab.jpg"
              alt="Meja kerja perbaikan software Android remote TechFixSoftware"
              fill
              priority
              fetchPriority="high"
              sizes="100vw"
              className="animate-hero-breath object-cover object-center opacity-50"
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  "linear-gradient(110deg, rgba(11,18,32,0.95) 0%, rgba(11,18,32,0.82) 52%, rgba(15,118,110,0.34) 100%)",
              }}
            />
          </div>

          <div className="relative z-10 mx-auto max-w-[1200px] px-4 lg:px-8">
            <div className="max-w-2xl">
              <p className="animate-hero-1 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-1.5 text-xs font-semibold tracking-wide text-[#2DD4BF] backdrop-blur-sm">
                <span className="h-2 w-2 rounded-full bg-[#2DD4BF]" />
                Spesialis Software Android Remote &middot; Se-Indonesia
              </p>

              <h1 className="animate-hero-2 mt-6 font-heading text-4xl font-bold leading-[1.08] tracking-[-0.03em] text-white sm:text-5xl lg:text-[3.75rem]">
                Servis Software Android, Tanpa Perlu ke Toko.
              </h1>

              <p className="animate-hero-3 mt-5 max-w-xl text-base leading-relaxed text-white/80 sm:text-lg">
                Tangani bootloop, mati total EDL 9008, root Magisk/KernelSU, unlock bootloader,
                hingga install custom ROM secara remote. Biaya {priceLabel}, disepakati sebelum
                eksekusi.
              </p>

              <div className="animate-hero-4 mt-9 flex flex-col gap-3.5 sm:flex-row sm:items-center">
                <Link href="/diagnosa" prefetch={true} className="btn-pill-outline-light">
                  <span>Diagnosa Cepat</span>
                </Link>
                <a href="#konsultasi" className="btn-pill-primary">
                  <span>Konsultasi Sekarang</span>
                  <IconArrowRight className="h-4 w-4" />
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* =================================================================
            BAND 3–4: Overlapping 4-Card Strip + Brand Teal "Cara Kerja" Band
            ================================================================= */}
        <section className="band-teal band-rounded-b relative pb-20 lg:pb-28">
          <div className="mx-auto max-w-[1200px] px-4 lg:px-8">
            {/* Overlapping 4-Card Strip (-01 to -04) */}
            {heroStripServices.length > 0 && (
              <div className="relative z-20 -mt-28 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:-mt-32 lg:grid-cols-4">
                {heroStripServices.map((srv, idx) => (
                  <Reveal key={srv.id} delay={idx * 80} className="h-full">
                    <Link
                      href={`/services/${srv.slug}`}
                      prefetch={true}
                      className="group flex h-full flex-col justify-between rounded-2xl bg-white p-6 text-[#0B1220] shadow-[0_18px_40px_rgba(11,18,32,0.14)] transition-transform duration-200 hover:-translate-y-1.5"
                    >
                      <div>
                        <span className="font-mono text-xs font-semibold text-[#5B6576]">
                          &mdash; {String(idx + 1).padStart(2, "0")}
                        </span>
                        <h2 className="mt-3 font-heading text-lg font-bold leading-snug text-[#0B1220] transition-colors group-hover:text-[#0F766E]">
                          {srv.name}
                        </h2>
                        <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-[#5B6576]">
                          {leadParagraph(srv.description)}
                        </p>
                      </div>
                      <span className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F766E]">
                        <span>Selengkapnya</span>
                        <IconArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                      </span>
                    </Link>
                  </Reveal>
                ))}
              </div>
            )}

            {/* How We Work Editorial Intro + Geometric Dual-Circle Artwork */}
            <div className="mt-16 grid grid-cols-1 items-center gap-10 lg:mt-24 lg:grid-cols-12">
              <div className="lg:col-span-8">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-white/80">
                  Cara Kerja Remote
                </p>
                <p className="mt-4 font-heading text-2xl font-bold leading-[1.28] text-white sm:text-3xl lg:text-[2.15rem]">
                  Cukup siapkan PC Windows dan kabel USB di rumah. Anda bisa memantau setiap
                  langkah pengerjaan secara langsung di layar tanpa perlu kirim HP atau keluar
                  rumah.
                </p>
                <div className="mt-8">
                  <Link href="/cara-kerja" prefetch={true} className="btn-pill-inverse">
                    <span>Pelajari Alur Layanan</span>
                    <IconArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>

              <div className="hidden justify-end lg:col-span-4 lg:flex" aria-hidden="true">
                <svg
                  viewBox="0 0 260 180"
                  className="h-44 w-64 text-white"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <circle cx="95" cy="90" r="76" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.5" />
                  <circle cx="165" cy="90" r="76" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeOpacity="0.85" strokeWidth="1.5" />
                  <circle
                    className="animate-orbital-spin"
                    cx="165"
                    cy="90"
                    r="36"
                    stroke="currentColor"
                    strokeOpacity="0.65"
                    strokeWidth="1.5"
                    strokeDasharray="4 4"
                  />
                </svg>
              </div>
            </div>
          </div>
        </section>

        {/* =================================================================
            BAND 5: About / What We Offer Split + Offset Teal Backdrop Frame
            ================================================================= */}
        <section className="bg-white py-20 lg:py-28">
          <div className="mx-auto grid max-w-[1200px] grid-cols-1 items-center gap-12 px-4 lg:grid-cols-12 lg:gap-16 lg:px-8">
            <div className="lg:col-span-6">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#0F766E]">
                Tentang Kami &middot; Spesialis Software
              </p>
              <h2 className="mt-3 font-heading text-3xl font-bold leading-tight tracking-[-0.02em] text-[#0B1220] sm:text-4xl">
                Apa yang Kami Tawarkan
              </h2>
              <p className="mt-5 text-base leading-relaxed text-[#5B6576]">
                TechFixSoftware berfokus penuh pada penanganan perangkat lunak Android — mulai dari
                pemulihan bootloop, unbrick EDL 9008 / MediaTek BROM, flashing firmware resmi, root
                Magisk &amp; KernelSU, hingga pemasangan custom ROM stabil.
              </p>
              <p className="mt-4 text-base leading-relaxed text-[#5B6576]">
                Sebelum eksekusi, kami selalu menjelaskan estimasi biaya dan risiko data secara
                terbuka via WhatsApp agar Anda mengambil keputusan dengan tenang.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/tentang" prefetch={true} className="btn-pill-outline-teal">
                  <span>Profil Teknisi &amp; Standar Kerja</span>
                  <IconArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            <Reveal delay={120} className="lg:col-span-6">
              <div className="offset-frame-group relative mx-auto max-w-lg pl-4 pb-4 sm:pl-6 sm:pb-6">
                {/* Signature Offset Brand Teal Backdrop */}
                <div
                  aria-hidden="true"
                  className="offset-frame-back absolute bottom-0 left-0 h-[85%] w-[88%] rounded-2xl bg-[#0D9488]"
                />
                <div className="offset-frame-front relative overflow-hidden rounded-2xl bg-[#0B1220] shadow-xl">
                  <Image
                    src="/images/redesign/remote-session.jpg"
                    alt="Proses diagnosa dan flashing software Android jarak jauh"
                    width={960}
                    height={720}
                    loading="lazy"
                    sizes="(max-width: 1024px) 100vw, 520px"
                    className="aspect-[4/3] w-full object-cover"
                  />
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* =================================================================
            BAND 6: Services 3x2 Grid (#F4F7F6) + Overlapping Dark Photo CTA
            ================================================================= */}
        <section className="band-soft band-rounded-t pt-20 pb-32 lg:pt-28 lg:pb-44">
          <div className="mx-auto max-w-[1200px] px-4 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#0F766E]">
                Katalog Layanan
              </p>
              <h2 className="mt-3 font-heading text-3xl font-bold tracking-[-0.02em] text-[#0B1220] sm:text-4xl">
                Bagaimana Kami Bisa Membantu
              </h2>
              <p className="mt-3 text-base text-[#5B6576]">
                Harga di bawah adalah penanda awal. Nominal final disepakati setelah kendala
                perangkat Anda dicek terlebih dahulu.
              </p>
            </div>

            {gridServices.length > 0 && (
              <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {gridServices.map((srv, idx) => (
                  <Reveal key={srv.id} delay={(idx % 3) * 80} className="h-full">
                    <Link
                      href={`/services/${srv.slug}`}
                      prefetch={true}
                      className="group flex h-full flex-col justify-between rounded-2xl bg-white p-7 shadow-xs transition-all duration-200 hover:-translate-y-1.5 hover:shadow-lg"
                    >
                      <div>
                        <span className="inline-block rounded-full border border-[#0F766E]/35 bg-[#F0FDFA] px-3.5 py-1 text-xs font-semibold text-[#0F766E]">
                          {srv.category}
                        </span>
                        <h3 className="mt-4 font-heading text-xl font-bold leading-snug text-[#0B1220] transition-colors group-hover:text-[#0F766E]">
                          {srv.name}
                        </h3>
                        <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-[#5B6576]">
                          {leadParagraph(srv.description)}
                        </p>
                      </div>
                      <div className="mt-6 flex items-center justify-between border-t border-[#E2E8F0] pt-4">
                        <span className="font-mono text-sm font-semibold text-[#0B1220]">
                          {srv.priceFromLabel}
                        </span>
                        <span className="inline-flex items-center gap-1 text-sm font-semibold text-[#0F766E]">
                          <span>Detail</span>
                          <IconArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                        </span>
                      </div>
                    </Link>
                  </Reveal>
                ))}
              </div>
            )}

            <div className="mt-10 text-center">
              <Link href="/services" prefetch={true} className="btn-pill-outline-teal">
                <span>Lihat Semua Katalog Layanan</span>
                <IconArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>

        {/* =================================================================
            BAND 7: Midnight Navy (#0B1220) — Overlapping Photo CTA + Stats + Testimonials
            ================================================================= */}
        <section className="band-navy band-rounded relative pb-36 pt-1 lg:pb-44">
          <div className="mx-auto max-w-[1200px] px-4 lg:px-8">
            {/* Overlapping Dark Photo CTA Card */}
            <div className="relative z-20 -mt-24 overflow-hidden rounded-3xl bg-[#0B1220] shadow-2xl lg:-mt-32">
              <Image
                src="/images/redesign/cta-precision-banner.jpg"
                alt="Presisi penanganan software Android TechFixSoftware"
                fill
                loading="lazy"
                sizes="(max-width: 1200px) 100vw, 1136px"
                className="object-cover object-center opacity-45"
              />
              <div
                className="relative z-10 px-6 py-16 text-center sm:px-12 lg:py-20"
                style={{
                  background:
                    "linear-gradient(180deg, rgba(11,18,32,0.58) 0%, rgba(11,18,32,0.82) 100%)",
                }}
              >
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2DD4BF]">
                  Diagnosa Mandiri 30 Detik
                </p>
                <h2 className="mt-3 font-heading text-3xl font-bold text-white sm:text-4xl lg:text-5xl">
                  Cepat. Aman. Transparan.
                </h2>
                <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-white/80">
                  Belum yakin jenis kerusakan software HP Anda? Cek gejala dalam 3 klik untuk
                  melihat estimasi tindakan dan risiko data sebelum konsultasi.
                </p>
                <div className="mt-8 flex flex-wrap justify-center gap-3.5">
                  <Link href="/diagnosa" prefetch={true} className="btn-pill-inverse">
                    <span>Mulai Diagnosa Cepat</span>
                    <IconArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            </div>

            {/* Upper Split: "Apa yang Kami Tangani" + 3 Stacked Metrics */}
            <div className="mt-20 grid grid-cols-1 gap-12 lg:mt-24 lg:grid-cols-12 lg:gap-14">
              <div className="lg:col-span-5">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2DD4BF]">
                  Komitmen Layanan
                </p>
                <h2 className="mt-3 font-heading text-3xl font-bold leading-tight text-white sm:text-4xl">
                  Menangani Bootloop, Hardbrick, hingga Custom ROM Android.
                </h2>
                <p className="mt-4 text-base leading-relaxed text-white/75">
                  Setiap perangkat memiliki karakter chipset berbeda (Qualcomm, MediaTek, Exynos,
                  Tensor). Kami memastikan langkah kerja terukur dan transparan dari awal sampai
                  uji nyala.
                </p>
                <div className="mt-8">
                  <Link href="/services" prefetch={true} className="btn-pill-primary">
                    <span>Jelajahi Layanan</span>
                    <IconArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>

              <div className="divide-y divide-white/15 border-y border-white/15 lg:col-span-7">
                {METRICS.map((metric, idx) => (
                  <Reveal
                    key={metric.label}
                    delay={idx * 90}
                    className="grid grid-cols-1 gap-3 py-7 sm:grid-cols-12 sm:items-center sm:gap-6"
                  >
                    <div className="sm:col-span-5">
                      <p className="font-heading text-4xl font-bold tracking-tight text-[#2DD4BF] sm:text-5xl">
                        <AnimatedCounter value={metric.value} />
                      </p>
                      <p className="mt-1 text-sm font-semibold text-white">{metric.label}</p>
                    </div>
                    <p className="text-sm leading-relaxed text-white/75 sm:col-span-7">
                      {metric.description}
                    </p>
                  </Reveal>
                ))}
              </div>
            </div>

            {/* Lower Split: Interactive Tabbed Testimonials */}
            {tabTestimonials.length > 0 && (
              <div className="mt-20 border-t border-white/15 pt-20 lg:mt-24 lg:pt-24">
                <TestimonialTabs testimonials={tabTestimonials} />
              </div>
            )}
          </div>
        </section>

        {/* =================================================================
            BAND 8: Overlapping Guarantee Card + Supported ROMs & Brands + Articles
            ================================================================= */}
        <section className="bg-white pb-20 pt-1 lg:pb-28">
          <div className="mx-auto max-w-[1200px] px-4 lg:px-8">
            {/* Overlapping White Guarantee Card */}
            <div className="relative z-20 -mt-24 grid grid-cols-1 items-center gap-8 rounded-3xl border border-[#E2E8F0] bg-white p-7 shadow-[0_24px_60px_rgba(11,18,32,0.12)] sm:p-10 lg:-mt-28 lg:grid-cols-12 lg:gap-12 lg:p-12">
              <div className="lg:col-span-6">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F0FDFA] px-3.5 py-1 text-xs font-semibold text-[#0F766E]">
                  <IconShieldCheck className="h-4 w-4" />
                  <span>Garansi Transparansi</span>
                </span>
                <h2 className="mt-4 font-heading text-2xl font-bold leading-tight text-[#0B1220] sm:text-3xl lg:text-4xl">
                  Harga Disepakati di Muka, Progres Bisa Dipantau
                </h2>
                <p className="mt-4 text-base leading-relaxed text-[#5B6576]">
                  Tidak ada biaya tersembunyi. Sebelum flashing atau root dilakukan, Anda menerima
                  estimasi jelas dan kode pelacakan untuk mengecek progres penanganan kapan saja.
                </p>
                <div className="mt-7 flex flex-wrap gap-3">
                  <Link href="/cek-servis" prefetch={true} className="btn-pill-primary">
                    <span>Cek Status Servis</span>
                    <IconArrowRight className="h-4 w-4" />
                  </Link>
                  <Link href="/testimonials" prefetch={true} className="btn-pill-outline-teal">
                    <span>Lihat Bukti Servis</span>
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="overflow-hidden rounded-2xl bg-[#F4F7F6]">
                  <Image
                    src="/testimonials/bukti-unbrick-poco-m4-pro.jpg"
                    alt="Dokumentasi bukti keberhasilan unbrick dan pemulihan Android TechFixSoftware"
                    width={900}
                    height={675}
                    loading="lazy"
                    sizes="(max-width: 1024px) 100vw, 520px"
                    className="aspect-[4/3] w-full object-cover"
                  />
                </div>
              </div>
            </div>

            {/* Partners / Supported ROMs & Brands Grid (4x2 Tiles) */}
            <div className="mt-20 lg:mt-24">
              <div className="grid grid-cols-1 items-end gap-6 lg:grid-cols-12">
                <div className="lg:col-span-6">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#0F766E]">
                    Ekosistem Custom ROM &amp; Merek
                  </p>
                  <h2 className="mt-2 font-heading text-3xl font-bold tracking-[-0.02em] text-[#0B1220] sm:text-4xl">
                    Mendukung 14+ Custom ROM &amp; Merek Utama
                  </h2>
                </div>
                <p className="text-base leading-relaxed text-[#5B6576] lg:col-span-6">
                  Baik kembali ke firmware resmi pabrik maupun upgrade ke Custom ROM ringan dan
                  stabil — pilih panduan berdasarkan merek perangkat Android Anda.
                </p>
              </div>

              <div className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-4">
                {FEATURED_ROMS.map((rom) => (
                  <div
                    key={rom.name}
                    className="flex h-24 items-center justify-center gap-3 rounded-2xl bg-[#F4F7F6] px-4 transition-colors hover:bg-[#EAF2F0]"
                  >
                    <Image
                      src={rom.src}
                      alt={rom.name}
                      width={34}
                      height={34}
                      loading="lazy"
                      className="h-8 w-8 object-contain"
                    />
                    <span className="font-heading text-sm font-bold text-[#0B1220]">
                      {rom.name}
                    </span>
                  </div>
                ))}
              </div>

              {/* Quick Brand Pills */}
              <div className="mt-6 flex flex-wrap items-center gap-2.5">
                <span className="mr-1 text-xs font-semibold uppercase tracking-wider text-[#5B6576]">
                  Panduan Merek:
                </span>
                {BRAND_PROFILES.map((brand) => (
                  <Link
                    key={brand.slug}
                    href={`/merek/${brand.slug}`}
                    className="rounded-full border border-[#CBD5E1] bg-white px-4 py-1.5 text-xs font-semibold text-[#0B1220] transition-colors hover:border-[#0F766E] hover:bg-[#F0FDFA] hover:text-[#0F766E]"
                  >
                    {brand.shortName}
                  </Link>
                ))}
              </div>
            </div>

            {/* Latest Articles (3-Column Cards) */}
            {latestArticles.length > 0 && (
              <div className="mt-20 border-t border-[#E2E8F0] pt-20 lg:mt-24 lg:pt-24">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#0F766E]">
                      Artikel &amp; Panduan Teknis
                    </p>
                    <h2 className="mt-2 font-heading text-3xl font-bold tracking-[-0.02em] text-[#0B1220]">
                      Catatan Terbaru dari Teknisi
                    </h2>
                  </div>
                  <Link href="/articles" prefetch={true} className="btn-pill-outline-teal !min-h-[42px] !px-5 !text-sm">
                    <span>Semua Artikel</span>
                    <IconArrowRight className="h-4 w-4" />
                  </Link>
                </div>

                <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
                  {latestArticles.map((article) => (
                    <Link
                      key={article.id}
                      href={`/articles/${article.slug}`}
                      prefetch={true}
                      className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white transition-all duration-200 hover:-translate-y-1 hover:shadow-lg"
                    >
                      <div>
                        {article.coverImageUrl && (
                          <div className="aspect-[16/10] w-full overflow-hidden bg-[#F4F7F6]">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={article.coverImageUrl}
                              alt={article.title}
                              loading="lazy"
                              decoding="async"
                              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                            />
                          </div>
                        )}
                        <div className="p-6">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="rounded-full border border-[#0F766E]/30 bg-[#F0FDFA] px-3 py-0.5 font-semibold text-[#0F766E]">
                              Panduan
                            </span>
                            <span className="text-[#5B6576]">
                              {formatDate(article.publishedAt)}
                            </span>
                          </div>
                          <h3 className="mt-3.5 font-heading text-lg font-bold leading-snug text-[#0B1220] transition-colors group-hover:text-[#0F766E]">
                            {article.title}
                          </h3>
                          {article.content && (
                            <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-[#5B6576]">
                              {leadParagraph(article.content)}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="px-6 pb-6">
                        <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F766E]">
                          <span>Baca Selengkapnya</span>
                          <IconArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* =================================================================
            BAND 9: FAQ Asymmetric Split (Left 35% Title | Right 65% Accordion)
            ================================================================= */}
        <section className="border-t border-[#E2E8F0] bg-white py-20 lg:py-28">
          <div className="mx-auto grid max-w-[1200px] grid-cols-1 gap-10 px-4 lg:grid-cols-12 lg:gap-14 lg:px-8">
            <div className="lg:col-span-4">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#0F766E]">
                FAQ
              </p>
              <h2 className="mt-2 font-heading text-3xl font-bold leading-tight tracking-[-0.02em] text-[#0B1220] sm:text-4xl">
                Pertanyaan yang Sering Diajukan
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-[#5B6576]">
                Masih ada pertanyaan lain tentang kompatibilitas perangkat atau proses remote?
                Langsung tanyakan lewat form konsultasi di bawah.
              </p>
            </div>

            <div className="lg:col-span-8">
              <FaqAccordion items={HOME_FAQS} defaultOpenFirst />
            </div>
          </div>
        </section>

        {/* =================================================================
            BAND 10: Pre-Footer 50/50 Split Lead Capture Band (#0B1220)
            ================================================================= */}
        <section id="konsultasi" className="band-navy overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            <div className="px-4 py-16 sm:px-8 lg:col-span-6 lg:py-20 lg:pl-[max(2rem,calc((100vw-1200px)/2+2rem))] lg:pr-12">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2DD4BF]">
                Dukungan Remote 08.00 – 22.00 WIB
              </p>
              <h2 className="mt-3 font-heading text-3xl font-bold leading-tight text-white sm:text-4xl">
                Ceritakan Kendala HP Android Anda
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-white/75">
                Isi detail singkat di bawah — pesan otomatis terformat ke WhatsApp teknisi kami
                untuk pengecekan awal gratis.
              </p>

              <div className="mt-7">
                <ConsultationForm
                  variant="dark"
                  whatsappConfigured={whatsappConfigured}
                  whatsappNumber={setting?.whatsappNumber ?? null}
                />
              </div>
            </div>

            <div className="relative min-h-[320px] lg:col-span-6 lg:min-h-full">
              <Image
                src="/images/redesign/hero-android-lab.jpg"
                alt="Konsultasi teknis perbaikan software Android TechFixSoftware"
                fill
                loading="lazy"
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover object-center"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#0B1220]/70 via-transparent to-transparent lg:bg-gradient-to-r lg:from-[#0B1220]/60 lg:to-transparent"
              />
            </div>
          </div>
        </section>
      </main>

      {/* ===================================================================
          BAND 11: Brand Teal Footer (#0F766E)
          =================================================================== */}
      <PublicFooter />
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
    </div>
  );
}
