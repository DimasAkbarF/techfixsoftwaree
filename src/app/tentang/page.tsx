import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PublicHeader } from "@/components/public/public-header";
import { PublicFooter } from "@/components/public/public-footer";
import { PageHero } from "@/components/public/page-hero";
import { JsonLd } from "@/components/seo/json-ld";
import { breadcrumb, pageSeo } from "@/lib/seo";
import { SITE_AUTHOR, SITE_NAME, SITE_URL } from "@/lib/site";
import {
  IconArrowRight,
  IconBrandAndroid,
  IconDeviceDesktop,
  IconExternalLink,
  IconShieldCheck,
  IconUserCheck,
} from "@tabler/icons-react";

export const revalidate = 300;

const CHIPSET_STACKS = [
  { label: "Qualcomm", detail: "Fastboot · EDL 9008" },
  { label: "MediaTek", detail: "BROM · Preloader" },
  { label: "Samsung", detail: "Odin · Download Mode" },
  { label: "Pixel & AOSP", detail: "KernelSU · Custom ROM" },
] as const;

export const metadata: Metadata = pageSeo({
  title: `Tentang Kami & Profil Teknisi — ${SITE_NAME}`,
  description:
    "Profil TechFixSoftware dan teknisi Dimas Akbar: spesialis servis software Android remote se-Indonesia (Qualcomm, MediaTek, Samsung Odin, Google Tensor).",
  path: "/tentang",
});

const PRINCIPLES = [
  {
    icon: IconDeviceDesktop,
    title: "Remote Transparan Real-Time",
    body: "Setiap sesi remote (AnyDesk, UltraViewer, atau TeamViewer) berjalan langsung di layar komputer Anda sehingga seluruh tahapan bisa dipantau penuh.",
  },
  {
    icon: IconShieldCheck,
    title: "Protokol Cadangan & Kejujuran Risiko",
    body: "Sebelum eksekusi root atau flashing, teknisi mencadangkan partisi boot asli bila memungkinkan dan menjelaskan risiko data atau kompatibilitas aplikasi secara terbuka.",
  },
  {
    icon: IconBrandAndroid,
    title: "Fokus Khusus Software Android",
    body: "Kami menangani bootloop, unbrick EDL 9008/BROM, flashing firmware resmi, root Magisk/KernelSU/APatch, custom ROM, unlock bootloader, dan downgrade — bukan ganti sparepart hardware.",
  },
  {
    icon: IconUserCheck,
    title: "Harga Disepakati Sebelum Proses",
    body: "Biaya awal mulai dari Rp50.000. Nominal final selalu dikonfirmasi via WhatsApp sebelum pengerjaan dimulai, tanpa biaya tersembunyi.",
  },
];

export default function TentangPage() {
  const aboutLd = {
    "@context": "https://schema.org",
    "@type": "AboutPage",
    name: `Tentang Kami — ${SITE_NAME}`,
    url: `${SITE_URL}/tentang`,
    isPartOf: { "@id": `${SITE_URL}/#website` },
    mainEntity: { "@id": `${SITE_URL}/#business` },
    author: { "@id": `${SITE_URL}/#author` },
  };

  return (
    <div className="page-canvas min-h-screen bg-white">
      <PublicHeader active="tentang" overlay />

      <PageHero
        eyebrow="Profil & Standar Kerja"
        title={`Tentang ${SITE_NAME}`}
        description="Layanan spesialis servis software Android jarak jauh (remote) ke seluruh Indonesia sejak 2025, serta tatap muka sesuai perjanjian untuk area Rangkasbitung & Jabodetabek tanpa toko fisik."
        breadcrumbs={[
          { label: "Beranda", href: "/" },
          { label: "Tentang Kami" },
        ]}
      >
        <Link href="/kontak" prefetch={true} className="btn-pill-primary">
          <span>Konsultasi via WhatsApp</span>
          <IconArrowRight className="h-4 w-4" />
        </Link>
      </PageHero>

      <main id="main">
        <JsonLd data={aboutLd} />
        <JsonLd
          data={breadcrumb([
            { name: "Beranda", path: "/" },
            { name: "Tentang", path: "/tentang" },
          ])}
        />

        {/* Technician Profile Split with Offset Teal Frame */}
        <section className="mx-auto grid max-w-[1200px] grid-cols-1 items-center gap-12 px-4 py-16 lg:grid-cols-12 lg:gap-16 lg:px-8 lg:py-24">
          <div className="lg:col-span-6">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#0F766E]">
              Teknisi &amp; Peninjau Teknis
            </p>
            <h2 className="mt-2 font-heading text-3xl font-bold tracking-[-0.02em] text-[#0B1220] sm:text-4xl">
              {SITE_AUTHOR.name}
            </h2>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs font-medium text-[#5B6576]">
              <span className="rounded-full border border-[#99F6E4] bg-[#F0FDFA] px-3 py-1 font-semibold text-[#0F766E]">
                Aktif Sejak 2025
              </span>
              <span className="rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1">
                Remote Se-Indonesia &amp; COD Rangkasbitung
              </span>
            </div>
            <p className="mt-4 text-base leading-relaxed text-[#0B1220]">
              Setiap sesi perbaikan remote maupun panduan teknis di TechFixSoftware ditangani dan
              ditinjau langsung oleh {SITE_AUTHOR.name} tanpa perantara — mulai dari diagnosa awal,
              pencadangan partisi penting, hingga pengujian perangkat setelah proses flashing atau
              root selesai.
            </p>

            <dl className="mt-5 grid grid-cols-2 gap-2.5">
              {CHIPSET_STACKS.map((stack) => (
                <div
                  key={stack.label}
                  className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5"
                >
                  <dt className="text-xs font-bold text-[#0B1220]">{stack.label}</dt>
                  <dd className="mt-0.5 font-mono text-xs text-[#5B6576]">{stack.detail}</dd>
                </div>
              ))}
            </dl>

            <div className="mt-7 flex flex-wrap items-center gap-4">
              <Link href="/testimonials" prefetch={true} className="btn-pill-outline-teal">
                <span>Lihat Bukti Servis</span>
                <IconArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="https://dimasakbar.xyz/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-1.5 px-2 text-sm font-semibold text-[#0F766E] underline decoration-[#0F766E]/40 underline-offset-4 transition-colors hover:text-[#0B1220] hover:decoration-[#0B1220]"
              >
                <span>Portofolio dimasakbar.xyz</span>
                <IconExternalLink className="h-4 w-4" />
              </a>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="offset-frame-group relative mx-auto max-w-lg pl-4 pb-4 sm:pl-6 sm:pb-6">
              <div
                aria-hidden="true"
                className="offset-frame-back absolute bottom-0 left-0 h-[85%] w-[88%] rounded-2xl bg-[#0D9488]"
              />
              <div className="offset-frame-front relative overflow-hidden rounded-2xl bg-[#0B1220] shadow-xl">
                <Image
                  src="/images/redesign/technician-workstation.jpg"
                  alt="Meja kerja diagnostik dan flashing software Android TechFixSoftware"
                  width={1200}
                  height={900}
                  loading="lazy"
                  sizes="(max-width: 1024px) 100vw, 520px"
                  className="aspect-[4/3] w-full object-cover"
                />
              </div>
            </div>
          </div>
        </section>

        {/* 4 Principles Band */}
        <section className="band-soft band-rounded-t py-16 lg:py-24">
          <div className="mx-auto max-w-[1200px] px-4 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#0F766E]">
                Standar Pengerjaan
              </p>
              <h2 className="mt-2 font-heading text-3xl font-bold text-[#0B1220]">
                4 Prinsip Kerja TechFixSoftware
              </h2>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
              {PRINCIPLES.map((item) => (
                <div
                  key={item.title}
                  className="rounded-2xl border border-[#E2E8F0] bg-white p-7"
                >
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#F0FDFA] text-[#0F766E]">
                    <item.icon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-4 font-heading text-lg font-bold text-[#0B1220]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#5B6576]">{item.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Navy CTA Band */}
        <section className="band-navy py-16 lg:py-20">
          <div className="mx-auto flex max-w-[1200px] flex-col items-start justify-between gap-6 px-4 sm:flex-row sm:items-center lg:px-8">
            <div className="max-w-xl">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2DD4BF]">
                Transparan &amp; Terukur
              </p>
              <h2 className="mt-2 font-heading text-2xl font-bold text-white sm:text-3xl">
                Ingin Cek Kondisi Perangkat Anda Dulu?
              </h2>
              <p className="mt-2 text-sm text-white/75">
                Gunakan Diagnosa Cepat 30 detik atau hubungi teknisi langsung lewat WhatsApp.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/diagnosa" className="btn-pill-inverse">
                <span>Diagnosa Cepat</span>
                <IconArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/services" className="btn-pill-outline-light">
                <span>Katalog Layanan</span>
              </Link>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
