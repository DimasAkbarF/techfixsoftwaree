import * as React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { getPublishedServices } from "@/lib/public-data";
import { PublicHeader } from "@/components/public/public-header";
import { PublicFooter } from "@/components/public/public-footer";
import { PageHero } from "@/components/public/page-hero";
import { ServiceCatalog } from "./service-catalog";
import { JsonLd } from "@/components/seo/json-ld";
import { BRAND_PROFILES } from "@/lib/brands";
import { breadcrumb, leadParagraph, pageSeo } from "@/lib/seo";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { IconArrowRight } from "@tabler/icons-react";

export const revalidate = 300;

export const metadata: Metadata = pageSeo({
  title: `Layanan Kami — ${SITE_NAME}`,
  description:
    "Katalog jasa servis software Android: root Magisk/KernelSU, unbrick EDL 9008, fix bootloop, custom ROM, UBL, dan flash firmware.",
  path: "/services",
});

export default async function ServicesCatalogPage() {
  const rawServices = await getPublishedServices();
  const services = rawServices.map((s) => ({
    id: s.id,
    name: s.name,
    slug: s.slug,
    category: s.category,
    summary: leadParagraph(s.description),
    priceFromLabel: s.priceFromLabel,
    icon: s.icon,
  }));

  return (
    <div className="page-canvas min-h-screen bg-white">
      <PublicHeader active="katalog" overlay />

      <PageHero
        eyebrow="Katalog Layanan"
        title="Layanan Servis Software Android"
        description="Solusi teknis penanganan bootloop, hardbrick EDL 9008, stuck logo, flashing firmware resmi, root Magisk/KernelSU, dan custom ROM. Biaya mulai Rp50.000, disepakati langsung via WhatsApp."
        breadcrumbs={[
          { label: "Beranda", href: "/" },
          { label: "Layanan Kami" },
        ]}
      >
        <div className="flex flex-wrap gap-3">
          <Link href="/diagnosa" prefetch={true} className="btn-pill-primary">
            <span>Diagnosa Cepat 30 Detik</span>
            <IconArrowRight className="h-4 w-4" />
          </Link>
          <Link href="/cara-kerja" prefetch={true} className="btn-pill-outline-light">
            <span>Cara Kerja Remote</span>
          </Link>
        </div>
      </PageHero>

      <main id="main">
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "CollectionPage",
            name: `Layanan Kami — ${SITE_NAME}`,
            url: `${SITE_URL}/services`,
            isPartOf: { "@id": `${SITE_URL}/#website` },
            about: { "@id": `${SITE_URL}/#business` },
          }}
        />
        <JsonLd
          data={breadcrumb([
            { name: "Beranda", path: "/" },
            { name: "Layanan Kami", path: "/services" },
          ])}
        />

        <section className="mx-auto max-w-[1200px] px-4 py-16 lg:px-8 lg:py-20">
          <ServiceCatalog services={services} />
        </section>

        {/* Brand Matrix Band */}
        <section className="band-soft band-rounded-t py-16 lg:py-20">
          <div className="mx-auto max-w-[1200px] px-4 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#0F766E]">
                Panduan per Merek
              </p>
              <h2 className="mt-2 font-heading text-2xl font-bold text-[#0B1220] sm:text-3xl">
                Layanan Berdasarkan Merek Android
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#5B6576]">
                Pilih panduan dan cakupan penanganan software sesuai chipset serta merek perangkat
                Anda.
              </p>
            </div>
            <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
              {BRAND_PROFILES.map((brand) => (
                <Link
                  key={brand.slug}
                  href={`/merek/${brand.slug}`}
                  className="group flex items-center justify-between rounded-2xl border border-[#E2E8F0] bg-white px-5 py-4 text-sm font-bold text-[#0B1220] transition-all hover:-translate-y-0.5 hover:border-[#0F766E] hover:text-[#0F766E] hover:shadow-md"
                >
                  <span>{brand.shortName}</span>
                  <IconArrowRight className="h-4 w-4 shrink-0 text-[#5B6576] transition-transform group-hover:translate-x-0.5 group-hover:text-[#0F766E]" />
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* Dark Navy CTA Band */}
        <section className="band-navy py-16 lg:py-20">
          <div className="mx-auto flex max-w-[1200px] flex-col items-start justify-between gap-6 px-4 sm:flex-row sm:items-center lg:px-8">
            <div className="max-w-xl">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2DD4BF]">
                Konsultasi Gratis
              </p>
              <h2 className="mt-2 font-heading text-2xl font-bold text-white sm:text-3xl">
                Kendala HP Anda tidak tercantum di atas?
              </h2>
              <p className="mt-2 text-sm text-white/75">
                Ceritakan kronologi dan tipe perangkat Anda via WhatsApp untuk pengecekan awal.
              </p>
            </div>
            <Link href="/kontak" className="btn-pill-inverse shrink-0">
              <span>Hubungi Teknisi</span>
              <IconArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
