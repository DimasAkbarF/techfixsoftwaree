import type { Metadata } from "next";
import Link from "next/link";
import { PublicHeader } from "@/components/public/public-header";
import { PublicFooter } from "@/components/public/public-footer";
import { PageHero } from "@/components/public/page-hero";
import { Reveal } from "@/components/public/reveal";
import { SERVICE_STEPS } from "@/lib/service-flow";
import { JsonLd } from "@/components/seo/json-ld";
import { breadcrumb, pageSeo } from "@/lib/seo";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { IconArrowRight, IconDeviceDesktop, IconMapPin } from "@tabler/icons-react";

export const revalidate = 300;

export const metadata: Metadata = pageSeo({
  title: "Cara Kerja Servis Remote — TechFixSoftware",
  description:
    "Alur servis software Android remote via AnyDesk/USB ke seluruh Indonesia dalam 4 tahap transparan: diagnosa WA, kesepakatan biaya, eksekusi, dan uji nyala.",
  path: "/cara-kerja",
});

const PREPARATION = [
  {
    title: "Perangkat Android",
    body: "HP yang bermasalah dengan baterai diusahakan minimal 40%.",
  },
  {
    title: "PC / Laptop Windows",
    body: "Windows 10/11 64-bit dan aplikasi AnyDesk atau UltraViewer untuk sesi remote.",
  },
  {
    title: "Kabel USB Data Original",
    body: "Kabel berkualitas baik agar koneksi Fastboot/EDL/Odin tidak terputus saat flashing.",
  },
  {
    title: "Koneksi Internet & Backup",
    body: "Internet stabil untuk mengunduh firmware resmi, serta cadangkan data penting bila HP masih bisa diakses.",
  },
];

export default function CaraKerjaPage() {
  return (
    <div className="page-canvas min-h-screen bg-white">
      <PublicHeader active="cara-kerja" overlay />

      <PageHero
        eyebrow="Alur Transparan"
        title="Cara Kerja Layanan TechFixSoftware"
        description="Servis software Android berjalan dalam empat tahap jelas: konsultasi keluhan via WhatsApp, kesepakatan biaya awal mulai Rp50.000, eksekusi remote via PC & kabel USB, lalu uji nyala bersama."
        breadcrumbs={[
          { label: "Beranda", href: "/" },
          { label: "Cara Kerja" },
        ]}
      >
        <Link href="/services" prefetch={true} className="btn-pill-primary">
          <span>Lihat Katalog Layanan</span>
          <IconArrowRight className="h-4 w-4" />
        </Link>
      </PageHero>

      <main id="main">
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "WebPage",
            name: `Cara Kerja Servis Remote — ${SITE_NAME}`,
            url: `${SITE_URL}/cara-kerja`,
            isPartOf: { "@id": `${SITE_URL}/#website` },
            about: { "@id": `${SITE_URL}/#business` },
          }}
        />
        <JsonLd
          data={breadcrumb([
            { name: "Beranda", path: "/" },
            { name: "Cara Kerja", path: "/cara-kerja" },
          ])}
        />

        {/* 4 Steps Grid */}
        <section className="mx-auto max-w-[1200px] px-4 py-16 lg:px-8 lg:py-20">
          <ol className="space-y-6">
            {SERVICE_STEPS.map((step, index) => (
              <li key={step.title}>
                <Reveal
                  delay={index * 75}
                  className="grid grid-cols-1 gap-6 rounded-3xl border border-[#E2E8F0] bg-white p-7 shadow-xs md:grid-cols-12 md:p-8"
                >
                  <div className="md:col-span-4">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#F0FDFA] font-mono text-sm font-bold text-[#0F766E]">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <h2 className="mt-4 font-heading text-xl font-bold text-[#0B1220]">
                      {step.title}
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-[#5B6576]">{step.summary}</p>
                  </div>

                  <div className="grid gap-5 md:col-span-8 md:grid-cols-2">
                    <div className="rounded-2xl bg-[#F4F7F6] p-5">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#0F766E]">
                        Yang Anda Lakukan
                      </p>
                      <p className="mt-2 text-sm leading-relaxed text-[#0B1220]">{step.customer}</p>
                    </div>
                    <div className="rounded-2xl bg-[#F4F7F6] p-5">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#0B1220]">
                        Yang TechFixSoftware Lakukan
                      </p>
                      <p className="mt-2 text-sm leading-relaxed text-[#5B6576]">{step.provider}</p>
                    </div>
                  </div>
                </Reveal>
              </li>
            ))}
          </ol>
        </section>

        {/* Online vs Offline + Preparation Band */}
        <section className="band-soft band-rounded-t py-16 lg:py-20">
          <div className="mx-auto max-w-[1200px] space-y-16 px-4 lg:px-8">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#0F766E]">
                Metode Pengerjaan
              </p>
              <h2 className="mt-2 font-heading text-2xl font-bold text-[#0B1220] sm:text-3xl">
                Pilihan Remote Online atau Tatap Muka
              </h2>
              <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
                <div className="rounded-2xl border border-[#E2E8F0] bg-white p-7">
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#F0FDFA] text-[#0F766E]">
                    <IconDeviceDesktop className="h-5 w-5" />
                  </span>
                  <h3 className="mt-4 font-heading text-lg font-bold text-[#0B1220]">
                    Online Remote (Se-Indonesia)
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#5B6576]">
                    Pengerjaan jarak jauh melalui PC Windows Anda via AnyDesk, UltraViewer, atau
                    TeamViewer. Seluruh proses bisa Anda tonton secara langsung tanpa kirim HP.
                  </p>
                </div>
                <div className="rounded-2xl border border-[#E2E8F0] bg-white p-7">
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#F0FDFA] text-[#0F766E]">
                    <IconMapPin className="h-5 w-5" />
                  </span>
                  <h3 className="mt-4 font-heading text-lg font-bold text-[#0B1220]">
                    Tatap Muka / Offline (Area Rangkasbitung)
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#5B6576]">
                    Device dan kabel USB diserahkan sesuai perjanjian waktu &amp; lokasi yang
                    disepakati lewat WhatsApp, tanpa toko fisik.
                  </p>
                </div>
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#0F766E]">
                Checklist Persiapan
              </p>
              <h2 className="mt-2 font-heading text-2xl font-bold text-[#0B1220] sm:text-3xl">
                Yang Perlu Disiapkan Sebelum Mulai
              </h2>
              <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {PREPARATION.map((item, idx) => (
                  <div key={item.title} className="rounded-2xl border border-[#E2E8F0] bg-white p-6">
                    <span className="font-mono text-xs font-semibold text-[#0F766E]">
                      &mdash; {String(idx + 1).padStart(2, "0")}
                    </span>
                    <h3 className="mt-3 font-heading text-base font-bold text-[#0B1220]">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#5B6576]">{item.body}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Navy CTA Band */}
        <section className="band-navy py-16 lg:py-20">
          <div className="mx-auto flex max-w-[1200px] flex-col items-start justify-between gap-6 px-4 sm:flex-row sm:items-center lg:px-8">
            <div className="max-w-xl">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2DD4BF]">
                Siap Memulai?
              </p>
              <h2 className="mt-2 font-heading text-2xl font-bold text-white sm:text-3xl">
                Mulai dari Konsultasi Keluhan Anda
              </h2>
              <p className="mt-2 text-sm text-white/75">
                Harga final selalu disepakati via WhatsApp sebelum perangkat ditangani.
              </p>
            </div>
            <Link href="/#konsultasi" className="btn-pill-inverse shrink-0">
              <span>Konsultasi Sekarang</span>
              <IconArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
